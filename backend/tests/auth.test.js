// tests/auth.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { RefreshToken } from '../src/models/RefreshToken.js';
import { PendingSignup } from '../src/models/PendingSignup.js';
import { User } from '../src/models/User.js';
import { Otp } from '../src/models/Otp.js';
import { sanitizeInput } from '../src/middleware/sanitize.js';
import { changePassword } from '../src/modules/users/profile.service.js';
import { login, startForgotPassword, startSignup } from '../src/modules/auth/auth.service.js';
import {
  signAccessToken,
  signResetToken,
  verifyAccessToken,
  verifyResetToken,
} from '../src/services/token.service.js';
import { ROLES } from '../src/constants/roles.js';

const request = (server, method, path, body) =>
  new Promise((resolve, reject) => {
    const { port } = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: payload
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
          : {},
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });

test('JWT access and reset tokens round-trip cleanly', () => {
  const user = { id: '507f1f77bcf86cd799439011', role: ROLES.CUSTOMER, email: 'u@example.com' };
  const access = signAccessToken(user);
  const accessPayload = verifyAccessToken(access);
  assert.equal(accessPayload.sub, user.id);
  assert.equal(accessPayload.role, ROLES.CUSTOMER);

  const reset = signResetToken(user);
  const resetPayload = verifyResetToken(reset);
  assert.equal(resetPayload.sub, user.id);
  assert.equal(resetPayload.purpose, 'password-reset');

  assert.throws(() => verifyResetToken(access), /Invalid password reset token/);
});

test('Auth validation rejects bad payloads on signup, forgot-password, and reset-password', async () => {
  const server = app.listen(0);
  try {
    const badSignup = await request(server, 'POST', '/api/auth/signup', {
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    assert.equal(badSignup.status, 400);
    assert.equal(badSignup.body.success, false);

    const badForgot = await request(server, 'POST', '/api/auth/forgot-password', {
      email: 'invalid',
    });
    assert.equal(badForgot.status, 400);

    const badReset = await request(server, 'POST', '/api/auth/reset-password', {
      password: 'NewPassword123',
    });
    assert.equal(badReset.status, 400);

    const unauthMe = await request(server, 'GET', '/api/auth/me');
    assert.equal(unauthMe.status, 401);
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('Forgot password fails with 404 when account does not exist', async (t) => {
  t.mock.method(User, 'findOne', async () => null);

  await assert.rejects(
    () => startForgotPassword({ email: 'missing@example.com' }),
    (err) => err.statusCode === 404 && /no account found/i.test(err.message)
  );
});

test('Customer login issues JWT tokens directly without 2FA OTP', async (t) => {
  const passwordHash = await bcrypt.hash('Password123!', 4);
  const fakeUser = {
    _id: '507f1f77bcf86cd799439011',
    id: '507f1f77bcf86cd799439011',
    name: 'Sadia',
    email: 'sadia@example.com',
    role: ROLES.CUSTOMER,
    passwordHash,
    save: async () => {},
    toJSON: () => ({ id: '507f1f77bcf86cd799439011', name: 'Sadia', email: 'sadia@example.com', role: ROLES.CUSTOMER }),
  };

  t.mock.method(User, 'findOne', () => ({ select: async () => fakeUser }));
  t.mock.method(RefreshToken, 'create', async () => ({}));

  const session = await login({ email: 'sadia@example.com', password: 'Password123!' });
  assert.equal(session.user.email, 'sadia@example.com');
  assert.ok(session.accessToken);
  assert.ok(session.refreshToken);
  assert.equal(verifyAccessToken(session.accessToken).sub, fakeUser.id);
});

test('Signup stores bcrypt passwordHash instead of plaintext', async (t) => {
  let savedUpdate = null;
  t.mock.method(User, 'exists', async () => null);
  t.mock.method(PendingSignup, 'findOneAndUpdate', async (_q, update) => {
    savedUpdate = update;
    return update;
  });
  t.mock.method(Otp, 'findOne', async () => null);
  t.mock.method(Otp, 'findOneAndUpdate', async () => ({}));

  await startSignup({ name: 'Rafi', email: 'rafi@example.com', password: 'PlainPassword123' });
  assert.ok(savedUpdate.passwordHash);
  assert.notEqual(savedUpdate.passwordHash, 'PlainPassword123');
  assert.ok(savedUpdate.passwordHash.startsWith('$2'));
  assert.equal(await bcrypt.compare('PlainPassword123', savedUpdate.passwordHash), true);
});

test('sanitizeInput strips MongoDB operator and dotted keys', () => {
  const req = {
    body: { email: 'a@b.com', $ne: 'x', nested: { 'a.b': 1, ok: 2 } },
    params: { '$where': 'bad', id: '123' },
  };
  sanitizeInput(req, {}, () => {});
  assert.deepEqual(req.body, { email: 'a@b.com', nested: { ok: 2 } });
  assert.deepEqual(req.params, { id: '123' });
});

test('changePassword verifies currentPassword and hashes newPassword', async (t) => {
  const oldHash = await bcrypt.hash('OldPass123!', 4);
  const fakeUser = {
    _id: '507f1f77bcf86cd799439011',
    passwordHash: oldHash,
    save: async () => {},
  };

  t.mock.method(User, 'findById', () => ({ select: async () => fakeUser }));
  t.mock.method(RefreshToken, 'updateMany', async () => ({}));

  await assert.rejects(
    () => changePassword(fakeUser._id, { currentPassword: 'WrongPassword', newPassword: 'NewPass123!' }),
    (err) => err.statusCode === 400 && /current password is incorrect/i.test(err.message)
  );

  await changePassword(fakeUser._id, { currentPassword: 'OldPass123!', newPassword: 'NewPass123!' });
  assert.notEqual(fakeUser.passwordHash, 'NewPass123!');
  assert.equal(await bcrypt.compare('NewPass123!', fakeUser.passwordHash), true);
});

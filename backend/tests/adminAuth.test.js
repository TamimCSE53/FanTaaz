// tests/adminAuth.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { ROLES } from '../src/constants/roles.js';
import { User } from '../src/models/User.js';
import { startAdminLogin, verifyAdminLogin } from '../src/modules/adminAuth/adminAuth.service.js';
import {
  signAccessToken,
  signAdminToken,
  verifyAccessToken,
  verifyAdminToken,
} from '../src/services/token.service.js';

test('Admin JWT uses separate secret and rejects customer tokens', () => {
  const admin = { id: '507f1f77bcf86cd799439099', role: ROLES.ADMIN, email: env.ADMIN_EMAIL };
  const adminToken = signAdminToken(admin);
  const customerToken = signAccessToken({ ...admin, role: ROLES.CUSTOMER });

  const payload = verifyAdminToken(adminToken);
  assert.equal(payload.scope, 'admin');
  assert.equal(payload.email, env.ADMIN_EMAIL);

  assert.throws(() => verifyAdminToken(customerToken), /Invalid admin token/);
  assert.throws(() => verifyAccessToken(adminToken), /Invalid access token/);
});

test('Admin login strictly enforces fixed ADMIN_EMAIL on login and verify', async () => {
  await assert.rejects(
    () => startAdminLogin({ email: 'other@example.com', password: 'Password123!' }),
    (err) => err.statusCode === 403 && /authorized admin email/i.test(err.message)
  );

  await assert.rejects(
    () => verifyAdminLogin({ email: 'other@example.com', code: '123456' }),
    (err) => err.statusCode === 403 && /authorized admin email/i.test(err.message)
  );
});

test('Protected admin routes reject unauthenticated requests', async () => {
  const server = app.listen(0);
  try {
    const res = await new Promise((resolve, reject) => {
      const { port } = server.address();
      http
        .get(`http://127.0.0.1:${port}/api/admin/products`, (r) => {
          let data = '';
          r.on('data', (c) => (data += c));
          r.on('end', () => resolve({ status: r.statusCode, body: JSON.parse(data) }));
        })
        .on('error', reject);
    });
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('Admin and customer logout clear auth cookies with matching attributes', async () => {
  const server = app.listen(0);
  try {
    const { port } = server.address();
    const post = (path) =>
      new Promise((resolve, reject) => {
        const req = http.request(
          { hostname: '127.0.0.1', port, path, method: 'POST' },
          (res) => {
            res.resume();
            res.on('end', () => resolve({ status: res.statusCode, cookies: res.headers['set-cookie'] || [] }));
          }
        );
        req.on('error', reject);
        req.end();
      });

    const adminOut = await post('/api/admin/auth/logout');
    assert.equal(adminOut.status, 200);
    assert.ok(adminOut.cookies.some((c) => c.startsWith('adminToken=;') && c.includes('HttpOnly')));

    const userOut = await post('/api/auth/logout');
    assert.equal(userOut.status, 200);
    assert.ok(userOut.cookies.some((c) => c.startsWith('accessToken=;') && c.includes('HttpOnly')));
    assert.ok(userOut.cookies.some((c) => c.startsWith('refreshToken=;') && c.includes('HttpOnly')));
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('Replayed adminToken is rejected after admin logout bumps adminTokenVersion', async (t) => {
  let tokenVersion = 0;
  const adminUser = {
    _id: '507f1f77bcf86cd799439099',
    id: '507f1f77bcf86cd799439099',
    role: ROLES.ADMIN,
    email: env.ADMIN_EMAIL,
    get adminTokenVersion() {
      return tokenVersion;
    },
    toJSON() {
      return { id: this.id, role: this.role, email: this.email };
    },
  };

  t.mock.method(User, 'updateOne', async () => {
    tokenVersion += 1;
    return { modifiedCount: 1 };
  });
  t.mock.method(User, 'findById', async () => adminUser);

  const token = signAdminToken(adminUser);
  const server = app.listen(0);
  try {
    const { port } = server.address();
    const call = (method, path) =>
      new Promise((resolve, reject) => {
        const req = http.request(
          {
            hostname: '127.0.0.1',
            port,
            path,
            method,
            headers: { Authorization: `Bearer ${token}` },
          },
          (res) => {
            res.resume();
            res.on('end', () => resolve(res.statusCode));
          }
        );
        req.on('error', reject);
        req.end();
      });

    assert.equal(await call('GET', '/api/admin/auth/me'), 200);
    assert.equal(await call('POST', '/api/admin/auth/logout'), 200);
    assert.equal(await call('GET', '/api/admin/auth/me'), 401);
  } finally {
    await new Promise((r) => server.close(r));
  }
});

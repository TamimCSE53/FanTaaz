// tests/orders.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';
import { ALLOWED_STATUS_TRANSITIONS, ORDER_STATUS } from '../src/constants/orderStatus.js';
import {
  calculateShippingCents,
  fromCents,
  priceAfterDiscount,
  toCents,
} from '../src/utils/money.js';
import { slugify } from '../src/utils/slugify.js';

test('Pricing, discount, and shipping math match storefront rules', () => {
  assert.equal(priceAfterDiscount(1199, 14), 1031);
  assert.equal(priceAfterDiscount(189, 35), 123);
  assert.equal(priceAfterDiscount(100, 99), 10); // Clamped at 90% max discount

  assert.equal(fromCents(calculateShippingCents(toCents(4999), true)), 60);
  assert.equal(fromCents(calculateShippingCents(toCents(5000), true)), 0);
  assert.equal(fromCents(calculateShippingCents(0, false)), 0);

  assert.equal(slugify('Smart TV & Accessories'), 'smart-tv-and-accessories');
});

test('Order status transition table enforces cancellation and delivery rules', () => {
  assert.deepEqual(ALLOWED_STATUS_TRANSITIONS[ORDER_STATUS.PROCESSING], [
    ORDER_STATUS.SHIPPED,
    ORDER_STATUS.CANCELLED,
  ]);
  assert.deepEqual(ALLOWED_STATUS_TRANSITIONS[ORDER_STATUS.SHIPPED], [ORDER_STATUS.DELIVERED]);
  assert.deepEqual(ALLOWED_STATUS_TRANSITIONS[ORDER_STATUS.DELIVERED], []);
  assert.deepEqual(ALLOWED_STATUS_TRANSITIONS[ORDER_STATUS.CANCELLED], []);
});

test('Health and API root endpoints respond with standard envelope', async () => {
  const server = app.listen(0);
  try {
    const { port } = server.address();
    const getJson = (path) =>
      new Promise((resolve, reject) => {
        http
          .get(`http://127.0.0.1:${port}${path}`, (res) => {
            let data = '';
            res.on('data', (c) => (data += c));
            res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
          })
          .on('error', reject);
      });

    const health = await getJson('/health');
    assert.equal(health.status, 200);
    assert.deepEqual(health.body, { success: true, data: { status: 'ok' } });

    const root = await getJson('/api');
    assert.equal(root.status, 200);
    assert.equal(root.body.data.name, 'Wasir Express API');

    const missing = await getJson('/api/does-not-exist');
    assert.equal(missing.status, 404);
    assert.equal(missing.body.success, false);
  } finally {
    await new Promise((r) => server.close(r));
  }
});

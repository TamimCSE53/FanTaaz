// tests/orders.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';
import { ALLOWED_STATUS_TRANSITIONS, ORDER_STATUS } from '../src/constants/orderStatus.js';
import { Order } from '../src/models/Order.js';
import {
  trackOrderPublic,
  updateOrderPaymentStatus,
  updateOrderStatus,
} from '../src/modules/orders/order.service.js';
import { createOrderSchema } from '../src/modules/orders/order.validation.js';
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

test('updateOrderStatus transitions processing -> shipped and notifies customer', async (t) => {
  const fakeOrder = {
    _id: '507f1f77bcf86cd799439055',
    orderNumber: 'WE-TEST-01',
    status: ORDER_STATUS.PROCESSING,
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    total: 1500,
    items: [],
    user: { name: 'Sadia', email: 'sadia@example.com' },
    save: async () => {},
    populate: async () => {},
    toJSON: () => ({ orderNumber: 'WE-TEST-01', status: fakeOrder.status }),
  };

  t.mock.method(Order, 'findOne', async () => fakeOrder);

  const updated = await updateOrderStatus('WE-TEST-01', ORDER_STATUS.SHIPPED);
  assert.equal(updated.status, ORDER_STATUS.SHIPPED);

  await assert.rejects(
    () => updateOrderStatus('WE-TEST-01', ORDER_STATUS.CANCELLED),
    (err) => err.statusCode === 400
  );
});

test('QR checkout validation requires paidAmount and admin payment toggle + tracking include items', async (t) => {
  const baseAddr = {
    fullName: 'Sadia Rahman',
    phone: '01712345678',
    line1: 'Road 4, Dhanmondi',
    city: 'Dhaka',
  };

  const invalidQr = createOrderSchema.safeParse({
    shippingAddress: baseAddr,
    paymentMethod: 'qr',
  });
  assert.equal(invalidQr.success, false);

  const validQr = createOrderSchema.safeParse({
    shippingAddress: baseAddr,
    paymentMethod: 'qr',
    paidAmount: 2500,
    paymentRef: 'QR-TXN-1',
  });
  assert.equal(validQr.success, true);

  const fakeOrder = {
    _id: '507f1f77bcf86cd799439056',
    orderNumber: 'WE-QR-01',
    status: ORDER_STATUS.PROCESSING,
    paymentMethod: 'qr',
    paymentStatus: 'pending',
    paidAmount: 2500,
    subtotal: 2440,
    shipping: 60,
    total: 2500,
    items: [{ title: 'Sony WH-1000XM5', qty: 1, unitPrice: 2440 }],
    createdAt: new Date(),
    save: async () => {},
    toJSON: () => ({ orderNumber: 'WE-QR-01', paymentStatus: fakeOrder.paymentStatus }),
  };

  t.mock.method(Order, 'findOne', async () => fakeOrder);

  const markedPaid = await updateOrderPaymentStatus('WE-QR-01', 'paid');
  assert.equal(markedPaid.paymentStatus, 'paid');

  const tracked = await trackOrderPublic('WE-QR-01');
  assert.equal(tracked.items.length, 1);
  assert.equal(tracked.items[0].title, 'Sony WH-1000XM5');
  assert.equal(tracked.items[0].qty, 1);
  assert.equal(tracked.items[0].amount, 2440);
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

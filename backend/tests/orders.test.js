// tests/orders.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';
import { ALLOWED_STATUS_TRANSITIONS, ORDER_STATUS } from '../src/constants/orderStatus.js';
import { Order } from '../src/models/Order.js';
import { Product } from '../src/models/Product.js';
import { User } from '../src/models/User.js';
import {
  deleteOrder,
  payUserOrder,
  trackOrderPublic,
  updateOrderPaymentStatus,
  updateOrderStatus,
} from '../src/modules/orders/order.service.js';
import { createOrderSchema, payOrderSchema } from '../src/modules/orders/order.validation.js';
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

test('payUserOrder supports QR pending verification and instant bKash/card payment', async (t) => {
  assert.equal(payOrderSchema.safeParse({ paymentMethod: 'qr' }).success, false);
  assert.equal(
    payOrderSchema.safeParse({ paymentMethod: 'bkash', bkashNumber: '01712345678' }).success,
    true
  );

  const userId = '507f1f77bcf86cd799439011';
  const order = {
    _id: '507f1f77bcf86cd799439077',
    orderNumber: 'WE-PAY-01',
    user: userId,
    status: ORDER_STATUS.PROCESSING,
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    paidAmount: 0,
    total: 1200,
    items: [{ title: 'Smart Watch', qty: 1, unitPrice: 1200 }],
    shippingAddress: { fullName: 'Sadia', phone: '01712345678', line1: 'Road 4', city: 'Dhaka' },
    save: async () => {},
    toJSON() {
      return {
        orderNumber: this.orderNumber,
        paymentMethod: this.paymentMethod,
        paymentStatus: this.paymentStatus,
        paidAmount: this.paidAmount,
      };
    },
  };

  t.mock.method(Order, 'findOne', async () => order);
  t.mock.method(User, 'findById', () => ({ select: async () => ({ name: 'Sadia', email: 's@e.com' }) }));

  const qrResult = await payUserOrder(userId, 'WE-PAY-01', {
    paymentMethod: 'qr',
    paidAmount: 1200,
    paymentRef: 'QR-99',
  });
  assert.equal(qrResult.paymentMethod, 'qr');
  assert.equal(qrResult.paymentStatus, 'pending');
  assert.equal(qrResult.paidAmount, 1200);

  const bkashResult = await payUserOrder(userId, 'WE-PAY-01', {
    paymentMethod: 'bkash',
    bkashNumber: '01712345678',
  });
  assert.equal(bkashResult.paymentMethod, 'bkash');
  assert.equal(bkashResult.paymentStatus, 'paid');

  await assert.rejects(
    () => payUserOrder(userId, 'WE-PAY-01', { paymentMethod: 'bkash', bkashNumber: '01712345678' }),
    (err) => err.statusCode === 400 && /already paid/i.test(err.message)
  );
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

test('deleteOrder deletes order and restores stock only for processing orders', async (t) => {
  const stockUpdates = [];
  const deletedFilters = [];

  t.mock.method(Product, 'updateOne', async (filter, update) => {
    stockUpdates.push({ filter, update });
    return { modifiedCount: 1 };
  });
  t.mock.method(Order, 'deleteOne', async (filter) => {
    deletedFilters.push(filter);
    return { deletedCount: 1 };
  });

  const processingOrder = {
    _id: '507f1f77bcf86cd799439081',
    orderNumber: 'WE-DEL-01',
    status: ORDER_STATUS.PROCESSING,
    items: [{ product: 'prod-1', qty: 2 }],
  };
  const deliveredOrder = {
    _id: '507f1f77bcf86cd799439082',
    orderNumber: 'WE-DEL-02',
    status: ORDER_STATUS.DELIVERED,
    items: [{ product: 'prod-2', qty: 3 }],
  };

  let currentOrder = processingOrder;
  t.mock.method(Order, 'findOne', async () => currentOrder);

  const res1 = await deleteOrder('WE-DEL-01');
  assert.deepEqual(res1, { deletedId: '507f1f77bcf86cd799439081', orderNumber: 'WE-DEL-01' });
  assert.equal(stockUpdates.length, 1);
  assert.deepEqual(stockUpdates[0].update, { $inc: { stock: 2 } });

  currentOrder = deliveredOrder;
  const res2 = await deleteOrder('WE-DEL-02');
  assert.deepEqual(res2, { deletedId: '507f1f77bcf86cd799439082', orderNumber: 'WE-DEL-02' });
  assert.equal(stockUpdates.length, 1);
  assert.deepEqual(deletedFilters, [
    { _id: '507f1f77bcf86cd799439081' },
    { _id: '507f1f77bcf86cd799439082' },
  ]);
});

// tests/storage.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { UploadedImage } from '../src/models/UploadedImage.js';
import { deleteUploadedImage, saveUploadedImage } from '../src/services/storage.service.js';

const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const mockDbConnected = (t) => {
  const previous = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
  Object.defineProperty(mongoose.connection, 'readyState', {
    value: 1,
    configurable: true,
    writable: true,
  });
  t.after(() => {
    if (previous) Object.defineProperty(mongoose.connection, 'readyState', previous);
    else delete mongoose.connection.readyState;
  });
};

test('saveUploadedImage and deleteUploadedImage persist images in MongoDB when connected', async (t) => {
  mockDbConnected(t);

  const created = [];
  const deleted = [];

  t.mock.method(UploadedImage, 'create', async (doc) => {
    created.push(doc);
    return doc;
  });
  t.mock.method(UploadedImage, 'deleteOne', async (filter) => {
    deleted.push(filter);
    return { deletedCount: 1 };
  });

  const url = await saveUploadedImage({ buffer: PNG_BYTES, ext: 'png' });
  assert.match(url, /^\/uploads\/[0-9a-f-]+\.png$/);
  assert.equal(created.length, 1);
  assert.equal(created[0].contentType, 'image/png');
  assert.deepEqual(created[0].data, PNG_BYTES);

  await deleteUploadedImage(url);
  assert.deepEqual(deleted, [{ filename: url.replace('/uploads/', '') }]);
});

test('GET /uploads/:filename serves stored MongoDB image with cache headers', async (t) => {
  mockDbConnected(t);
  t.mock.method(UploadedImage, 'findOne', ({ filename }) => ({
    lean: async () =>
      filename === 'persisted-test.png'
        ? { filename, contentType: 'image/png', data: PNG_BYTES }
        : null,
  }));

  const server = app.listen(0);
  try {
    const { port } = server.address();
    const hit = await new Promise((resolve, reject) => {
      http
        .get(`http://127.0.0.1:${port}/uploads/persisted-test.png`, { agent: false }, (res) => {
          const chunks = [];
          res.on('data', (c) => chunks.push(c));
          res.on('end', () =>
            resolve({
              status: res.statusCode,
              headers: res.headers,
              body: Buffer.concat(chunks),
            })
          );
        })
        .on('error', reject);
    });

    assert.equal(hit.status, 200);
    assert.equal(hit.headers['content-type'], 'image/png');
    assert.match(hit.headers['cache-control'] || '', /max-age=31536000/);
    assert.deepEqual(hit.body, PNG_BYTES);

    const missStatus = await new Promise((resolve, reject) => {
      http
        .get(`http://127.0.0.1:${port}/uploads/missing-file.png`, { agent: false }, (res) => {
          res.resume();
          res.on('end', () => resolve(res.statusCode));
        })
        .on('error', reject);
    });
    assert.equal(missStatus, 404);
  } finally {
    server.closeAllConnections?.();
    await new Promise((r) => server.close(r));
  }
});

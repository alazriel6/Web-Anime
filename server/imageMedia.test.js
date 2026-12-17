import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createImageMediaRouter, imageType, publicAddress } from './imageMedia.js';
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j6gAAAABJRU5ErkJggg==', 'base64');

test('only browser image formats are accepted, not HTML or active SVG documents', () => {
  assert.deepEqual(imageType(png), ['image/png', 'png']);
  assert.deepEqual(imageType(Buffer.from([255, 216, 255, 0])), ['image/jpeg', 'jpg']);
  assert.equal(imageType(Buffer.from('<html>error</html>')), null);
  assert.equal(imageType(Buffer.from('<svg onload="alert(1)"></svg>')), null);
});
test('remote image addresses must be public, including IPv6 and mapped-address cases', () => {
  for (const address of ['127.0.0.1', '10.0.0.1', '172.16.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '2001:db8::1', '2002:7f00:1::1']) assert.equal(publicAddress(address), false, address);
  assert.equal(publicAddress('8.8.8.8'), true);
  assert.equal(publicAddress('2606:4700:4700::1111'), true);
});
test('stored images open inline with their real MIME type; unsaved image previews require admin', async t => {
  const app = express(); let downloads = 0;
  app.use('/api/media/image', createImageMediaRouter({ query: async (_sql, [url]) => ({ rows: url === 'https://example.com/saved.jpg' ? [1] : [] }) }, (req, res, next) => req.headers.authorization === 'Bearer admin' ? next() : res.sendStatus(401), async () => { downloads++; return { bytes: png, type: imageType(png) }; }));
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const base = `http://127.0.0.1:${server.address().port}/api/media/image?url=`;
  const response = await fetch(base + encodeURIComponent('https://example.com/saved.jpg'));
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^image\/png/);
  assert.match(response.headers.get('content-disposition'), /^inline;/);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), png);
  await fetch(base + encodeURIComponent('https://example.com/saved.jpg'));
  assert.equal(downloads, 1);
  assert.equal((await fetch(base + encodeURIComponent('https://example.com/unsaved.jpg'))).status, 401);
  assert.equal((await fetch(base + encodeURIComponent('https://example.com/unsaved.jpg'), { headers: { Authorization: 'Bearer admin' } })).status, 200);
  assert.equal(downloads, 2);
  assert.equal((await fetch(base + encodeURIComponent('file:///etc/passwd'))).status, 400);
});

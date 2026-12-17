import test from 'node:test';
import assert from 'node:assert/strict';
import { saveAnimeWithVerifiedBanners } from './saveAnime.js';

const payload = { banner_image: '/home.jpg', detail_banner_image: '/detail.jpg', banner_position_x: 25, banner_position_y: 50, banner_zoom: 1, detail_banner_position_x: 75, detail_banner_position_y: 60, detail_banner_zoom: 1.2 };
test('old backend is rejected before any mutation', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => { calls.push(url); return new Response('', { status: 404 }); });
  await assert.rejects(saveAnimeWithVerifiedBanners('/anime/1', 'PUT', payload), /versi lama/);
  assert.deepEqual(calls, ['/api/admin/capabilities']);
});
test('success requires both saved banners and their framing to match the form', async t => {
  let record = { ...payload, banner_position_x: '25.00' };
  t.mock.method(globalThis, 'fetch', async (url, options) => Response.json(url.endsWith('capabilities') ? { separate_detail_banner: true } : options.method === 'PUT' ? { success: true, anime_id: 1 } : record));
  await saveAnimeWithVerifiedBanners('/anime/1', 'PUT', payload);
  record = { ...record, detail_banner_image: '' };
  await assert.rejects(saveAnimeWithVerifiedBanners('/anime/1', 'PUT', payload), /belum tersimpan/);
  record = { ...payload, detail_banner_zoom: 'invalid' };
  await assert.rejects(saveAnimeWithVerifiedBanners('/anime/1', 'PUT', payload), /Posisi banner/);
});

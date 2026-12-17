import { Router } from 'express';
import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import http from 'node:http';
import https from 'node:https';

const denied = new BlockList();
for (const [address, prefix] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.168.0.0', 16], ['192.88.99.0', 24], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]]) denied.addSubnet(address, prefix, 'ipv4');
const globalV6 = new BlockList();
globalV6.addSubnet('2000::', 3, 'ipv6');
for (const [address, prefix] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]]) denied.addSubnet(address, prefix, 'ipv6');
const problem = (message, status = 502) => Object.assign(new Error(message), { status });
export function publicAddress(address) {
  const family = isIP(address);
  return family === 4 ? !denied.check(address, 'ipv4') : family === 6 && globalV6.check(address, 'ipv6') && !denied.check(address, 'ipv6');
}
export function imageType(bytes) {
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return ['image/png', 'png'];
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return ['image/jpeg', 'jpg'];
  if (/^GIF8[79]a$/.test(bytes.subarray(0, 6).toString('ascii'))) return ['image/gif', 'gif'];
  if (bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP') return ['image/webp', 'webp'];
  if (bytes.subarray(4, 8).toString() === 'ftyp' && /avif|avis/.test(bytes.subarray(8, 32).toString())) return ['image/avif', 'avif'];
  return null;
}
async function downloadImage(input, redirects = 0) {
  let url;
  try { url = new URL(input); } catch { throw problem('Alamat gambar tidak valid.', 400); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port && !['80', '443'].includes(url.port)) throw problem('Alamat gambar tidak didukung.', 400);
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const records = isIP(host) ? [{ address: host, family: isIP(host) }] : await lookup(host, { all: true });
  if (!records.length || records.some(record => !publicAddress(record.address))) throw problem('Alamat gambar tidak diizinkan.', 400);
  const chosen = records.find(record => record.family === 4) || records[0];
  const limit = 15 * 1024 * 1024;
  return new Promise((resolve, reject) => {
    const request = (url.protocol === 'https:' ? https : http).get(url, {
      headers: { Accept: 'image/avif,image/webp,image/png,image/jpeg,image/gif', 'Accept-Encoding': 'identity', 'User-Agent': 'JacobAnime-ImageViewer/1.0' },
      // Pin the validated DNS result so a second DNS lookup cannot target a private address.
      lookup: (_hostname, options, callback) => options.all ? callback(null, [chosen]) : callback(null, chosen.address, chosen.family),
      signal: AbortSignal.timeout(12000),
    }, response => {
      if ([301, 302, 303, 307, 308].includes(response.statusCode)) {
        response.resume();
        if (redirects >= 3 || !response.headers.location) return reject(problem('Terlalu banyak pengalihan gambar.'));
        let next;
        try { next = new URL(response.headers.location, url).href; } catch { return reject(problem('Pengalihan gambar tidak valid.')); }
        downloadImage(next, redirects + 1).then(resolve, reject);
        return;
      }
      if (response.statusCode !== 200) { response.resume(); reject(problem('Host gambar belum dapat menampilkan file ini.')); return; }
      if (Number(response.headers['content-length']) > limit) { response.destroy(); reject(problem('Gambar maksimal 15 MB.', 413)); return; }
      const chunks = [];
      let length = 0;
      response.on('data', chunk => {
        length += chunk.length;
        if (length > limit) { response.destroy(); reject(problem('Gambar maksimal 15 MB.', 413)); } else chunks.push(chunk);
      });
      response.on('error', reject);
      response.on('end', () => {
        const bytes = Buffer.concat(chunks);
        const type = imageType(bytes);
        if (!type) { reject(problem('Tautan harus berupa gambar JPG, PNG, GIF, WebP, atau AVIF.', 415)); return; }
        resolve({ bytes, type });
      });
    });
    request.on('error', reject);
  });
}

export function createImageMediaRouter(pool, verifyAdmin, load = downloadImage, isPublicImage = () => false) {
  const router = Router(), cache = new Map();
  let cachedBytes = 0;
  router.get('/', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const url = req.query.url;
    if (typeof url !== 'string' || url.length > 4000 || !/^https?:\/\//i.test(url)) return res.status(400).json({ error: 'Alamat gambar tidak valid.' });
    async function serve() {
      const entry = cache.get(url);
      const image = entry && entry.until > Date.now() ? entry.image : await load(url);
      if (image !== entry?.image) {
        if (entry) { cache.delete(url); cachedBytes -= entry.image.bytes.length; }
        cache.set(url, { image, until: Date.now() + 300000 }); cachedBytes += image.bytes.length;
        while (cache.size > 64 || cachedBytes > 64 * 1024 * 1024) { const key = cache.keys().next().value; cachedBytes -= cache.get(key).image.bytes.length; cache.delete(key); }
      }
      res.set({ 'Content-Type': image.type[0], 'Content-Disposition': `inline; filename="anime-image.${image.type[1]}"`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=300' }).send(image.bytes);
    }
    const failed = error => { if (!res.headersSent) res.status(error.status || 502).json({ error: error.status ? error.message : 'Gambar dari internet belum dapat dimuat.' }); };
    try {
      if (isPublicImage(url)) { await serve(); return; }
      const stored = await pool.query('SELECT 1 FROM anime a LEFT JOIN anime_journal j ON j.anime_id=a.id WHERE a.image=$1 OR j.banner_image=$1 OR j.detail_banner_image=$1 LIMIT 1', [url]);
      if (stored.rows.length) await serve();
      else verifyAdmin(req, res, () => { serve().catch(failed); });
    } catch (error) { failed(error); }
  });
  return router;
}

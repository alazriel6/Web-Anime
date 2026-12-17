# Feed anime

Sidebar menampilkan lima anime per tab: Musim ini, Segera tayang, dan Populer. Sumber utama Jikan memakai data MyAnimeList; saat Jikan tidak terjangkau atau membatasi permintaan, feed memakai AniList. Nama sumber dan label skor selalu mengikuti penyedia sebenarnya. Skor AniList tidak ditampilkan sebagai skor MAL.

- Endpoint publik: `GET /api/discovery/anime?category=season|upcoming|popular`.
- Cache server 30 menit, permintaan bersamaan digabung, antrean request diberi jeda, dan kegagalan memiliki cooldown. Data terakhir masih dapat ditampilkan hingga 24 jam selama pembaruan dicoba di belakang layar.
- Browser memeriksa pembaruan setiap 10 menit untuk tab yang aktif dan saat kembali dari tab lain. Tidak ada label interval, cache, atau status sinkronisasi di antarmuka.
- Musim ditentukan menurut tanggal server; fallback Segera tayang mengambil musim berikutnya dan menangani pergantian tahun.
- Anime yang `mal_id`-nya sudah ada di koleksi membuka halaman detail lokal. Judul lain membuka halaman sumbernya di tab baru. Feed tidak menambah atau mengubah koleksi, rating pribadi, ulasan, banner, dan progres tontonan.
- Poster dari feed didaftarkan server ke penampil gambar publik yang sama. Hanya URL gambar dari host penyedia yang dikenal dan benar-benar diterima dalam feed yang didaftarkan. URL lain tetap mengikuti aturan akses sebelumnya. Gambar ditampilkan dengan `Content-Disposition: inline`.
- Anime acak tetap berganti lima menit sekali dan saat refresh. Keterangan intervalnya sudah dihapus dari tampilan.

Konfigurasi cache dan interval berada di `server/animeDiscovery.js` dan `client/src/components/common/AnimeDiscoveryPanel.jsx`. Tidak ada dependency atau migrasi database baru.

Validasi mencakup mapping sumber, kategori tetap, cache, stale refresh, throttling, kegagalan jaringan, fallback yang tidak salah menamai skor, kalender lintas tahun, poster publik, dan autentikasi admin yang sudah ada. Feed dan poster juga diuji melalui aplikasi lokal dengan data sumber sungguhan. Pada pengujian lokal, Jikan timeout; fallback AniList mengembalikan kelima judul pada ketiga kategori.

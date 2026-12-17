# 🌸 Web-AnimeList

Aplikasi **Web-AnimeList** adalah platform daftar anime dengan fitur pencarian, filter, sorting, pagination, serta rekomendasi anime trending.  
Dibangun dengan **React (Vite) untuk frontend** dan **Node.js + Express + PostgreSQL** untuk backend.

---

## ✨ Fitur Utama

- **Tampilan daftar / grid poster** — Pilihan diingat di browser. Filter dan urutan tetap dipertahankan saat berganti tampilan; halaman kembali ke awal.
- **Saran pencarian judul** — Ketik minimal dua karakter untuk melihat hingga enam saran beserta poster. Gunakan panah atas/bawah dan Enter untuk membuka detail, Escape untuk menutup, atau tombol cari untuk melihat semua hasil. Shortcut `/` memfokuskan pencarian. Saran memakai judul yang tersedia di katalog, termasuk pencocokan tanpa membedakan huruf besar, aksen, dan tanda baca.

- 🎴 **Daftar Anime Lengkap**  
  Menampilkan thumbnail, judul, tanggal rilis, catatan singkat, jumlah episode, season, genre, rating admin, dan skor MyAnimeList.

- 🔎 **Pencarian Anime**  
  Cari anime langsung melalui search box di navbar.

- 🗂 **Filter & Sorting**  
  - Filter: Season (misalnya *Winter 2024*), Genre, Tahun Rilis  
  - Sorting: Rating Admin, Skor MAL, Tahun Rilis, Judul A–Z  

- 📑 **Pagination**  
  Navigasi daftar anime dengan 10 item per halaman.

- 🚀 **Trending / Rekomendasi**  
  Anime populer ditampilkan di sidebar berdasarkan jumlah klik (click count), bersama pilihan berdasarkan rating Jacob.

- 📖 **Halaman Detail & Routing Khusus**  
  - `/anime-list`  
  - `/genre`  
  - `/tahun-rilis`  
  - `/about`  
  - `/anime/:id` (detail anime)

- 📊 **Analitik Click Count**  
  Thumbnail/judul membuka detail anime. Tombol **Buka anime** membuka link di tab baru dan menambah `click_count`.

---

## 📂 Struktur Proyek

- client/
  - `src/` — Kode React
  - `public/gambar/` — assets gambar contoh
  - `package.json` — scripts: `dev`, `build`, `preview`, `lint`
- server/
  - `server.js` — Express API endpoints
  - `db.js` — koneksi database (Postgres)
  - `package.json` — script: `start`

## Persyaratan

- Node.js 20.19 atau Node.js 22.12 ke atas (sesuai kebutuhan Vite)
- PostgreSQL (jika ingin menjalankan backend dengan DB lokal)

## Menjalankan secara lokal

**Cara cepat di Windows:** klik dua kali `run.bat` di folder utama proyek. Launcher memasang dependency jika belum tersedia, memeriksa migrasi database, menjalankan backend/frontend dalam satu jendela, dan membuka `http://127.0.0.1:5173` otomatis. PostgreSQL harus aktif dan `server/.env` sudah dikonfigurasi. Backend mengikuti `PORT` pada `.env`, sementara proxy frontend menyesuaikan otomatis. Biarkan jendela launcher terbuka; tekan **Enter** atau **Ctrl+C** untuk menghentikan kedua proses. Jika port sedang dipakai, launcher menampilkan pesan tanpa mematikan proses lain. Untuk menjalankan tanpa membuka browser, gunakan `run.bat --no-open`.

Langkah manual jika diperlukan:

Poster dan banner internet ditampilkan melalui `/api/media/image?url=...` agar **Open image in new tab** membuka gambar secara inline, meskipun host asal mengirim header unduhan. Byte gambar asli dipertahankan, tipe raster diperiksa, dan respons memakai `Content-Disposition: inline`. Format yang didukung: JPG, PNG, GIF, WebP, AVIF (maksimal 15 MB). URL yang tersimpan pada anime dapat dilihat publik; pratinjau URL baru memerlukan sesi admin. File lokal tetap dilayani langsung dari `client/public`.

Backend yang dijalankan lewat `run.bat` memuat ulang otomatis ketika file backend berubah. Form simpan memeriksa dukungan banner detail dan membaca ulang pengaturan setelah penyimpanan; backend lama tidak lagi dianggap berhasil mengubah banner. Jika alamat gambar custom gagal dimuat, pratinjau admin menampilkan pesan bahwa gambar cadangan sedang dipakai.

1. Clone repository ke mesin Anda.
https://github.com/alazriel6/Web-Anime.git

2. Jalankan backend (server):

   - Masuk ke folder `server` dan siapkan file `.env` berisi minimal `PORT` dan koneksi Postgres (lihat `server/db.js` jika perlu):

     PORT=5000
     PGHOST=localhost
     PGPORT=5432
     PGUSER=nama_user_database
     PGPASSWORD=password_database
     PGDATABASE=nama_database

   - Install dependencies dan jalankan server:

     cd server
     npm install
     npm start

   Server akan berjalan sesuai `PORT` di `.env` (contoh: `5000`).

3. Jalankan frontend (client):

     cd client
     npm install
     npm run dev

   Frontend default dijalankan oleh Vite (biasanya http://localhost:5173). Pastikan backend berjalan di `http://localhost:5000` atau sesuaikan URL di kode client.

Catatan: frontend mengakses API melalui path relatif `/api`. Vite meneruskan request ke `http://localhost:5000` melalui proxy di `client/vite.config.js`. Untuk deployment, arahkan `/api` pada domain frontend ke backend yang sama.

## Endpoint API (dari `server.js`)

- GET /api/explore/anime?category=ongoing|upcoming&page=1 — Daftar publik dengan pagination.
- GET /api/explore/schedule — Jadwal lengkap minggu berjalan dalam WIB.
- GET /api/explore/anime/:provider/:id — Metadata detail dan trailer dari sumber luar. [Halaman dan validasi](docs/anime-pages.md).

- GET /api/discovery/anime?category=season|upcoming|popular — Feed publik lima anime dari Jikan, dengan cache dan AniList sebagai cadangan. [Detail integrasi](docs/anime-discovery.md).

Panel pengelolaan ada di `/jacob`. Header dan navigasi digunakan bersama dengan halaman publik. Setelah login, admin dapat mencari, menambah, mengedit, dan menghapus anime. Penghapusan memerlukan konfirmasi di dialog.

- GET /api/anime/:id — Detail publik, termasuk sinopsis, studio, format, durasi, trailer, status/progres Jacob, ulasan, genre, dan musim
- POST /api/anime — Tambah anime (khusus admin)
- PUT /api/anime/:id — Perbarui detail, status/progres, ulasan, genre, dan musim; jumlah klik tetap dipertahankan (khusus admin)
- DELETE /api/anime/:id — Hapus anime beserta genre, musim, dan catatan Jacob (khusus admin)
- GET /api/admin/anime-import?query=... — Cari judul, ID MAL, atau tautan `myanimelist.net/anime/ID` dan kembalikan metadata untuk form (khusus admin; tidak menyimpan katalog)

Sebelum menjalankan backend versi ini, jalankan `npm run migrate` dari folder `server`. Migrasi dapat diulang dengan aman dan membuat tabel `anime_journal` yang terhubung ke `anime`; katalog lama tetap utuh. Akun PostgreSQL aplikasi memerlukan izin `CREATE` pada schema dan `REFERENCES` pada tabel `anime`.

Status tontonan (`untracked`, `plan_to_watch`, `watching`, `completed`, `on_hold`, `dropped`) adalah catatan Jacob. Anime lama tampil sebagai **Belum dicatat**. Progres tidak boleh melebihi jumlah episode yang diketahui; status selesai mengikuti jumlah episode. Ulasan terpisah dari sinopsis dan catatan singkat lama. Opsi spoiler menutup ulasan di tampilan pengunjung sampai dibuka; ini bukan pembatasan akses data.

Banner beranda memakai anime yang dipilih admin melalui **Edit/Tambah anime → Banner beranda**. Kolom `featured` dan `banner_image` disimpan di `anime_journal` oleh migrasi `002_anime_banner.sql`. Gambar banner bersifat opsional dan dapat berupa path lokal atau URL HTTP/HTTPS; jika kosong atau gagal dimuat, beranda memakai gambar horizontal bawaan yang tersedia, lalu poster. Empat pilihan awal beranda dan Naruto memiliki aset landscape lokal berukuran 1.721–1.900 piksel lebar, dengan sumber dan ukuran asli dicatat di `client/public/banners/SOURCES.md`. Pratinjau admin menunjukkan resolusi dan petunjuk bila sumber terlalu kecil atau vertikal. Untuk sumber Full HD, gunakan gambar asli minimal 1920 × 1080 piksel. Tanpa pilihan admin, beranda menampilkan empat anime dengan rating Jacob tertinggi. Pilihan diganti manual, tanpa autoplay. Hasil pencarian dan filter langsung menampilkan koleksi tanpa banner.

Admin dapat menyeret gambar pada pratinjau, memakai sentuhan atau tombol panah, mengatur posisi lewat slider, serta memilih pembesaran 100–200%. Tombol **Reset posisi** mengembalikan posisi tengah dan pembesaran 100%. Migrasi `003_banner_position.sql` menambahkan `banner_position_x`, `banner_position_y` (0–100), dan `banner_zoom` (1–2) untuk beranda; edit dari klien lama mempertahankan posisi yang sudah tersimpan.

**Banner detail anime** memiliki bagian pengaturan tersendiri pada form yang sama. Migrasi `005_detail_banner.sql` menambahkan `detail_banner_image`, `detail_banner_position_x`, `detail_banner_position_y`, dan `detail_banner_zoom`, tanpa menyalin/mengubah pengaturan beranda lama. Gambar, drag, slider, zoom, dan reset masing-masing banner bekerja terpisah. Banner detail tidak mengambil gambar custom beranda: jika kosong, detail memakai gambar landscape bawaan yang tersedia atau latar lembut dari poster agar tidak muncul poster vertikal kecil di ujung header. Pengaturan tetap hanya dapat diubah admin dan disimpan lewat tombol simpan anime. Setelah memperbarui backend, hentikan dan jalankan kembali `run.bat` agar endpoint terbaru aktif.

**Isi cepat data anime** tersedia pada form tambah/edit. Cari judul atau tempel tautan/ID MyAnimeList, pilih **Gunakan data**, periksa isian, lalu simpan. Metadata meliputi judul, poster, tanggal rilis yang diketahui, episode, sinopsis, genre, musim, studio, format, durasi, dan trailer. Rating/ulasan Jacob, status tontonan, catatan singkat, banner, serta link tontonan tidak ditimpa oleh impor. Sinopsis mengikuti bahasa sumber. Data yang belum diketahui tetap kosong dan dapat dilengkapi manual; tidak ada tanggal rilis yang ditebak.

Sumber utama adalah [Jikan v4](https://docs.api.jikan.moe/). Jika koneksi atau respons Jikan gagal, backend memakai [AniList GraphQL](https://docs.anilist.co/) sebagai cadangan dan melewati sumber utama yang gagal selama lima menit. Permintaan dicache selama sepuluh menit, dibatasi jedanya, dan memiliki timeout; 429 ditampilkan sebagai pesan untuk mencoba lagi. Skor AniList tidak dimasukkan ke kolom skor MAL. Saat memakai cadangan, skor MAL yang sudah ada untuk anime yang sama dipertahankan; anime baru dapat melengkapinya manual.

Migrasi `004_anime_mal_id.sql` menyimpan `mal_id` dan `metadata_source_url` di `anime_journal`. Indeks unik ID MAL mencegah duplikat lintas sumber; pencarian di form juga mengenali judul yang sudah ada dan menawarkan tautan edit. Sumber metadata tampil di form dan halaman detail. ID/sumber dipertahankan saat klien lama mengedit anime; admin dapat memilih **Lepas sumber** tanpa menghapus isi form. Kusonime/Otakudesu saat ini dapat diisi sebagai link tontonan secara manual; belum ada pengambilan metadata otomatis dari kedua situs tersebut. Fitur ini tidak memerlukan API key tambahan, tetapi backend harus dapat menghubungi layanan sumber.

Mutasi anime menggunakan transaksi PostgreSQL pada satu koneksi. Jalankan `npm test` di folder `server` untuk menguji proteksi endpoint, validasi, transaksi, dan rollback. Setelah mengubah backend, restart proses `npm start` yang sedang berjalan agar endpoint terbaru dimuat.

- GET /api/anime — Mengembalikan semua anime dengan field: id, title, image, release_date, note, rating, url, total_episodes, mal_score, click_count, genres (array), seasons (array)
- GET /api/trending — Mengembalikan anime terpopuler (ORDER BY click_count DESC LIMIT 12)
- POST /api/anime/:id/click — Menambah `click_count` untuk anime (dipanggil ketika user klik thumbnail/judul)

## Screenshots

Berikut beberapa screenshot tampilan aplikasi (disimpan di `client/public/screenshots/`):

![Home / Landing](/client/public/screenshots/Web-anime-list2.png)

![Detail Anime / Sidebar](/client/public/screenshots/Web-anime-list3.png)

![Filter by Genre / Season](/client/public/screenshots/Web-anime-list5.png)

![Trending And Tahun Rilis ](/client/public/screenshots/Web-anime-list1.png)

# Penyempurnaan koleksi Jacob

Delapan task dikerjakan dalam delapan commit terpisah. Framework tetap React/Vite, styling tetap CSS biasa dengan token yang tersedia. Task ini tidak mengubah data anime, skema database, atau kontrak API publik. Pekerjaan sebelumnya disimpan lebih dahulu dalam commit dasar `fc58843`.

| Task | File utama | Keputusan dan pemeriksaan manual |
| --- | --- | --- |
| 1. Background | `client/src/App.css` | Pseudo-element fixed memenuhi viewport, overlay terang dan fade ke warna halaman. Scroll dari hero sampai footer pada 360, 768, 1280, 1920px; tidak ada garis akhir gambar. |
| 2. Hero | `client/src/styles/animeSpotlight.css` | Gradient kiri lebih kuat, tinggi desktop 400px, gambar beranda memakai cover agar memenuhi frame. Uji panah, counter dan strip thumbnail. Posisi/zoom pilihan admin tetap berlaku; bagian gambar yang sudah terpotong pada sumber tidak bisa dipulihkan lewat CSS. |
| 3. Admin | `client/src/hooks/useIsAdmin.js`, `client/src/context/adminSession.js`, komponen navbar/kartu/detail/sidebar dan halaman admin | Satu keputusan sesi terverifikasi dan role admin. Sebagai publik periksa DOM: tidak ada Edit, Kelola atau Rating admin; login admin untuk melihatnya kembali. `client/src/lib/adminVisibility.test.js` merender komponen asli untuk pengunjung, role user, sesi loading dan admin. Test server yang sudah ada memverifikasi POST/PUT/DELETE ditolak dengan 401/403 untuk pengunjung, role salah, identitas salah, token kedaluwarsa dan signature salah. Middleware server sudah memenuhi syarat sehingga tidak perlu diubah. |
| 4. Rating/status | `client/src/components/AnimeRatingBadge.jsx`, `client/src/styles/ratingBadge.css`, `client/src/App.css`, `client/src/lib/ratingTone.js`, `client/src/lib/watchStatus.js` | Badge hijau ≥9, amber 7–<9, oranye <7, skor kosong netral; MAL sekunder. Status tetap dari `watch_status` dan `watched_episodes`; nilai kosong tidak dibuat-buat. Periksa anime dengan ketiga rentang skor dan filter Selesai/Sedang ditonton/Rencana. |
| 5. Catatan | `client/src/components/AnimeNote.jsx`, `client/src/styles/animeNote.css` | Kutipan dengan ikon kecil, huruf miring dan garis kiri. Berlaku pada daftar, poster, detail dan hero ketika deskripsinya memakai catatan. Bandingkan anime dengan catatan, tanpa catatan dan catatan hanya spasi; dua yang terakhir tidak membuat elemen kutipan. |
| 6. Sidebar/filter | `client/src/components/common/CollectionFilters.jsx`, `client/src/hooks/useCompactLayout.js`, `client/src/styles/content.css`, `client/src/styles/navbar.css` | Desktop sticky 104px di bawah navbar, tinggi dibatasi viewport dan bisa di-scroll. Di bawah 1024px filter memakai native dialog; panel lain mengikuti alur halaman. Buka Filter, ubah pilihan, Lihat hasil; uji Tab, Escape, fokus kembali ke pemicu dan resize. |
| 7. Keterbacaan | `client/src/lib/displayTitle.js`, `client/src/styles/content.css`, `client/src/styles/animeSpotlight.css`, komponen judul publik | Metadata 12–13px dengan abu gelap. Kata penghubung seperti `No`/`On` dinormalisasi menjadi `no`/`on`, nama dan akronim dipertahankan. Uji judul pada kartu, detail, sidebar, direktori dan saran pencarian; isi form/data asli tetap sama. |
| 8. UX | `client/src/components/main/content.jsx`, `client/src/components/common/RouteViewport.jsx`, `client/src/lib/collectionPresentation.js`, `client/src/components/common/CollectionSkeleton.jsx`, `client/src/components/AnimePoster.jsx`, navbar/sidebar | Mode Per halaman tetap default; Muat bertahap menyediakan tombol Muat lebih banyak tanpa menggeser scroll. Filter, sort dan ganti daftar/poster mereset jumlah hasil; state mode/page ada di URL. Navbar aktif/fokus lebih jelas, skeleton saat loading, poster lazy dengan dimensi eksplisit. Uji halaman berikutnya, mode bertahap, filter/sort, `/`, saran judul, Back, serta respons API yang diperlambat. |

## Widget anime acak

Widget aktivitas lama diganti Anime acak sesuai masukan lanjutan. Sidebar memilih lima anime berbeda dari koleksi, diacak ulang setiap lima menit dan saat halaman di-refresh. Pilihan tetap stabil selama filter atau sorting berubah. Jika katalog berubah karena penambahan/penghapusan anime, pilihan disusun ulang memakai data terbaru.

Interval ditentukan oleh `RANDOM_ANIME_INTERVAL_MS` di `client/src/lib/randomAnime.js`. Tab yang tidak aktif menunda rotasi hingga kembali terlihat. Rotasi menghindari lima judul sebelumnya bila jumlah anime mencukupi; katalog kecil menampilkan judul yang tersedia tanpa duplikasi. Tidak ada permintaan API tambahan atau penulisan ke database untuk proses pengacakan. Flag `VITE_COLLECTION_ACTIVITY` dan `VITE_POPULARITY_MIN_VIEWS` sudah tidak digunakan.

## Validasi

- `client: npm run lint` — lulus.
- `client: npm test` — 12 test lulus.
- `client: npm run build` — lulus.
- `server: npm test` — 33 test lulus, termasuk middleware autentikasi pada endpoint terpasang; dijalankan di luar sandbox karena koneksi HTTP localhost diblokir di sandbox.
- `client: npm run typecheck` — belum tersedia: `Missing script: typecheck`. Repo JavaScript/JSX ini belum memiliki konfigurasi dan script pemeriksaan tipe.
- Browser Edge: 360, 768, 1280 dan 1920px; tidak ada overflow horizontal atau error console pada skenario UI dengan fixture nonpersisten. Teruji kontrol publik/admin, drawer/Escape/fokus, sticky sidebar, carousel, filter, sorting, pencarian dan saran judul, daftar/poster, pagination, load more tanpa loncatan scroll, detail publik, serta skeleton.
- Lighthouse Accessibility pada halaman lokal dengan data asli: 100 pada mobile 360px dan desktop 1280px.

Test browser tidak menulis ke database. Audit otomatis tidak menggantikan pemeriksaan visual komposisi setiap gambar/banner yang dipilih admin.

Perubahan lanjutan sesuai masukan: bagian Referensi anime dihapus. Sidebar kini mengikuti scroll halaman dengan tinggi penuh, sehingga semua panel dapat dijangkau tanpa scrollbar internal.

Panel Jelajahi anime kini menyediakan tiga tab dari sumber luar, dengan pembaruan otomatis dan cadangan sumber. Label interval serta keterangan yang berulang di antarmuka sudah dihapus. Lihat [integrasi feed anime](anime-discovery.md).

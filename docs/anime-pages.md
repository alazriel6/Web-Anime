# Halaman jadwal, ongoing, segera tayang, dan trailer

## Halaman publik

Navbar memakai satu menu Jelajahi. Halaman induk `/jelajahi` membuka Ongoing sebagai bagian awal, dengan navigasi anak Ongoing, Segera tayang, dan Jadwal tayang yang tetap terpasang saat berpindah bagian.

| Alamat | Isi |
| --- | --- |
| `/jelajahi/jadwal` | Jadwal minggu berjalan, Senin–Minggu, pencarian judul dan waktu WIB. |
| `/jelajahi/ongoing` | Anime berstatus sedang tayang, 24 judul per halaman. |
| `/jelajahi/segera-tayang` | Anime yang belum tayang, 24 judul per halaman. |
| `/jelajahi/anime/:provider/:id` | Detail anime dari sumber luar, sinopsis, fakta dan trailer bila tersedia. |

Alamat lama `/ongoing`, `/segera-tayang`, dan `/jadwal-tayang` mengarah ke bagian baru sambil mempertahankan parameter halaman/hari. Tautan sidebar dan kartu membuka detail lokal bila `mal_id` cocok dengan koleksi; selain itu detail sumber luar tetap dibuka di dalam situs. Halaman sumber tetap tersedia sebagai tautan terpisah.

Sinopsis memakai pemformat tampilan bersama: spasi berulang dan indentasi dirapikan, baris yang terpotong disambung, serta baris kosong berlebihan menjadi satu jarak paragraf. Paragraf memakai line-height 1.7 dan jarak 10px. Blok sinopsis tidak lagi memiliki tinggi minimum buatan. Data asli dan pemformatan ulasan admin tidak diubah.

## Data dan waktu tayang

Endpoint GET publik baru berada di `/api/explore/anime`, `/api/explore/schedule` dan `/api/explore/anime/:provider/:id`. Jikan tetap menjadi sumber utama, dengan AniList saat Jikan tidak terjangkau. Tidak ada perubahan data koleksi atau migrasi database. Tulis/edit/hapus koleksi tetap memakai autentikasi admin yang sudah ada.

Daftar memiliki pagination sesuai `has_next_page` sumber. Total AniList yang sudah deprecated tidak dipakai sebagai jumlah pasti. Jadwal mengambil seluruh halaman minggu yang diperlukan sebelum mengembalikan hasil; data tidak dipotong menjadi lima judul seperti preview sidebar.

Minggu dimulai Senin dalam zona Asia/Jakarta. Broadcast Jepang yang melewati tengah malam dikonversi ke hari WIB yang benar; misalnya Senin 00:30 JST masuk Minggu 22:30 WIB pada kalender minggu berjalan. Jadwal AniList memakai timestamp episode dan nomor episode yang diberikan sumber. Jumlah total episode seri tidak dianggap sebagai nomor episode yang sedang tayang. Waktu yang belum diketahui tetap ditandai belum tersedia.

Cache server 30 menit, data terakhir dapat digunakan saat pembaruan dicoba, dan permintaan bersamaan digabung. Browser memeriksa pembaruan berkala serta saat tab kembali aktif. Request ke penyedia diberi jeda dan cooldown. Poster yang benar-benar diperoleh dari penyedia dikenal ikut didaftarkan ke penampil inline yang sudah ada.

## Trailer

Pemutar ada di detail koleksi dan detail sumber luar. Trailer koleksi memakai tautan tersimpan; bila belum ada dan `mal_id` tersedia, UI membaca trailer dari metadata tanpa menulis kembali ke database. Trailer kosong tidak membuat pemutar palsu.

YouTube dan Vimeo menggunakan URL embed dari host yang diizinkan. Pemutar baru dimuat setelah pengguna memilih Putar trailer; tautan ke halaman video tetap tersedia. URL dan parameter embed dinormalisasi, dengan penolakan host tiruan, kredensial, port lain dan skema non-HTTPS. Referrer iframe tetap tersedia sesuai persyaratan YouTube.

## Validasi

- Lint dan build frontend lulus; 17 test frontend dan 48 test server lulus.
- Test mencakup kalender WIB, perpindahan hari Jepang, seluruh halaman jadwal, pagination, cache/coalescing, fallback, identitas detail, trailer, validasi endpoint dan autentikasi yang sudah ada.
- Uji browser memakai data sungguhan pada 360, 768, 1280 dan 1920px: tidak ada overflow horizontal atau error aplikasi; navbar publik/admin, pencarian hari, navigasi keyboard, pagination/Back dan pemutar trailer diperiksa.
- Pengujian sumber mengembalikan 24 judul per halaman serta 109 slot jadwal minggu berjalan, menggunakan AniList ketika Jikan timeout.
- Lighthouse Accessibility 100 pada jadwal mobile/desktop, ongoing desktop, segera tayang mobile dan detail sumber mobile.

Data jadwal dan ketersediaan pemutaran video mengikuti penyedia; pemutar tidak mengubah hak akses atau pembatasan video dari pemiliknya.

# Taxi Mentaya Seberang — Portal Pemesanan Klotok

Prototipe web statis untuk **Sistem Informasi Pemesanan dan Pengelolaan Terpadu Persatuan Taxi Mentaya Seberang** (SKPL-TMS01, Kelompok 5, Jurusan Sistem Informasi UNDA).
HTML, CSS, dan JavaScript murni, tanpa build step, siap di-host di **GitHub Pages**.

## Halaman
| File | Use case SKPL |
|---|---|
| `index.html` | UCA00, UCF00: beranda, layanan, giliran, kalkulator tarif |
| `pesan.html` | UCD00: pemesanan klotok (reguler min. 3 orang, PP Bandara, kuliner) |
| `armada.html` | UCE00, UCG00: pencarian jadwal, 80 armada, profil klotok |
| `pembayaran.html` | Cek kode booking, konfirmasi dan unggah bukti bayar |
| `akun.html` | UCC00, UCB00: registrasi, login, pengaturan akun |
| `admin.html` | UCH00, UCI00, UCJ00: laporan, data klotok, antrean giliran |

## Struktur
```
index.html  pesan.html  armada.html  pembayaran.html  akun.html  admin.html  favicon.svg
css/style.css
js/data.js    (data, aturan tarif, penyimpanan)
js/main.js    (logika tiap halaman)
```

## Deploy ke GitHub Pages
1. Upload semua file (dengan struktur folder di atas) ke repository.
2. **Settings → Pages → Deploy from a branch → main / (root)**.
3. Buka `https://<username>.github.io/<repo>/`.

## Responsif
Layout fluid (grid/flex, `clamp()`), breakpoint berbasis `em` sehingga zoom browser dan jendela yang diperkecil otomatis beralih ke tampilan HP. Mendukung mode gelap dan `prefers-reduced-motion`.

## Mode demo (penting)
Semua data (pesanan, akun, antrean) disimpan di **localStorage** browser dan data awal adalah data contoh. Akun demo:
- Admin: `admin@taximentaya.com` / `admin123`
- Pengemudi: `opik@contoh.com` / `demo123`
- Penumpang: `penumpang@contoh.com` / `demo123`

Login dan hak akses di sini hanya simulasi sisi klien dan **tidak aman** untuk produksi. Untuk versi nyata, sesuai SKPL, gunakan backend (PHP + MySQL), HTTPS, hash password yang kuat di server (bcrypt/argon2, bukan MD5), dan WhatsApp gateway untuk notifikasi.

## Yang perlu Anda ganti
Di `js/data.js` bagian `CONFIG`: nomor WhatsApp, rekening, nama ketua, dan data klotok asli.

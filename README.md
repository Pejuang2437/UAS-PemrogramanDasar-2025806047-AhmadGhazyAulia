# iNext Indonesia - Gadget Inventory

Nama: Ahmad Ghazy Aulia
NIM: 2025806047
Kelas: Teknologi Informasi (pagi) semester 2
Tema Proyek: Gadget Inventory + Catatan Keuangan

Aplikasi Web ini dibuat untuk menyelesaikan Tugas UAS Semester Genap 2025/2026 Mata Kuliah Pemrograman Dasar

Aplikasi web untuk mencatat inventaris gadget: harga beli, total biaya perbaikan,
harga jual, dan keuntungan bersih — lengkap dengan foto unit, ringkasan cashflow,
dan mode gelap/terang.

Stack: **Node.js + Express (backend)** + **MySQL/phpMyAdmin (database)** + **HTML/CSS/JS (frontend)**.

Project ini sengaja dipisah jadi dua folder biar rapi:

```
gadget-inventory-js/
├── backend/           <- server, API, koneksi database, upload foto
│   ├── database.sql
│   ├── package.json
│   ├── .env.example
│   ├── server.js
│   ├── db.js
│   ├── check-setup.js
│   ├── uploads/        (foto unit tersimpan di sini)
│   └── routes/
│       ├── gadgets.js
│       ├── repairs.js
│       └── cashflow.js
└── frontend/          <- tampilan web (dibuka lewat browser)
    ├── index.html
    └── assets/
        ├── css/style.css
        └── js/app.js
```

**Catatan:** folder `frontend` tidak perlu dijalankan terpisah — server di
`backend` yang otomatis menyajikan halaman `frontend` ke browser. Jadi kamu
tetap cukup satu perintah (`npm start`) untuk menjalankan semuanya.

---

## Yang perlu disiapkan dulu

1. **XAMPP** atau **Laragon** (untuk MySQL + phpMyAdmin):
   - XAMPP: https://www.apachefriends.org
   - Laragon: https://laragon.org
2. **Node.js** versi LTS — https://nodejs.org

## Langkah 1 — Nyalakan MySQL

- **XAMPP**: XAMPP Control Panel → **Start** di baris MySQL (Apache tidak wajib)
- **Laragon**: klik **Start All** (atau minimal nyalakan MySQL)

## Langkah 2 — Buat database lewat phpMyAdmin

1. Buka `http://localhost/phpmyadmin`
2. Tab **Import** → pilih file `backend/database.sql` → klik **Go**

Database `gadget_inventory` beserta tabel dan contoh data akan otomatis dibuat.

## Langkah 3 — Masuk ke folder backend, install dependency

```bash
cd backend
npm install
```

## Langkah 4 — Buat file `.env`

Masih di dalam folder `backend`:

```bash
# Mac/Linux
cp .env.example .env

# Windows (Command Prompt)
copy .env.example .env
```

Isi default sudah cocok untuk XAMPP/Laragon:

```
DB_HOST=localhost
DB_PORT=3306
DB_NAME=gadget_inventory
DB_USER=root
DB_PASS=
PORT=3000
```

## Langkah 5 — Cek koneksi database

```bash
npm run check
```

Kalau muncul "Semua siap!" lanjut ke langkah berikutnya. Kalau ❌, baca pesan
errornya (biasanya MySQL belum nyala, database belum diimport, atau password salah).

## Langkah 6 — Jalankan servernya

```bash
npm start
```

Buka browser ke `http://localhost:3000` — aplikasi siap dipakai.

Untuk menjalankan lagi di lain waktu, cukup ulangi: nyalakan MySQL → `cd backend` → `npm start`.

---

## Fitur

- Tambah / edit / hapus gadget — nama, kategori, brand, kondisi, tanggal beli/jual
- **Foto unit** — unggah, ganti, atau hapus foto tiap gadget (JPG/PNG/WEBP, maks 5MB)
- **Mode gelap/terang** — tombol ikon matahari/bulan di pojok kanan atas, pilihan tersimpan otomatis di browser
- Status barang: **Ready**, **Sedang Diperbaikan**, **Terjual**, **Ditahan**
- Harga beli & harga jual per barang
- Catatan biaya perbaikan (bisa lebih dari satu per gadget, otomatis dijumlahkan)
- Keuntungan bersih otomatis = harga jual − harga beli − total perbaikan
- Dashboard ringkasan (total barang, ready, diperbaiki, terjual, modal tertanam, untung bersih)
- Tab **Cashflow** — ringkasan pembelian/perbaikan/penjualan + riwayat transaksi
- Pencarian & filter status

## Sudah pernah install versi lama (sebelum fitur foto/tema)?

1. Buka phpMyAdmin → database `gadget_inventory` → tab **SQL** → jalankan:
   ```sql
   ALTER TABLE gadgets ADD COLUMN photo VARCHAR(255) DEFAULT NULL AFTER notes;
   ```
2. Salin folder `uploads/` dan data lama kalau ada.
3. Jalankan `npm install` lagi di folder `backend` (ada dependency baru: `multer`).

## Kalau mau mulai ulang datanya

Buka phpMyAdmin → database `gadget_inventory` → hapus lalu import ulang `backend/database.sql`.

## Endpoint API

| Method | Endpoint                     | Keterangan                          |
|--------|--------------------------------|--------------------------------------|
| GET    | /api/gadgets                    | Daftar semua gadget                  |
| GET    | /api/gadgets/:id                 | Detail gadget + daftar perbaikannya  |
| POST   | /api/gadgets                     | Tambah gadget baru                   |
| PUT    | /api/gadgets/:id                 | Ubah data gadget                     |
| DELETE | /api/gadgets/:id                 | Hapus gadget                         |
| POST   | /api/gadgets/:id/photo            | Unggah/ganti foto unit               |
| DELETE | /api/gadgets/:id/photo            | Hapus foto unit                      |
| GET    | /api/repairs?gadget_id=ID         | Daftar perbaikan milik satu gadget   |
| POST   | /api/repairs                     | Tambah catatan perbaikan             |
| DELETE | /api/repairs/:id                  | Hapus catatan perbaikan              |
| GET    | /api/cashflow                     | Ringkasan + riwayat transaksi        |

// Jalankan file ini dulu untuk memastikan koneksi database sudah benar:
//   node check-setup.js
require('dotenv').config();
const mysql = require('mysql2/promise');

(async () => {
  console.log('Mengecek konfigurasi...\n');

  const cfg = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'gadget_inventory',
  };

  console.log(`Host     : ${cfg.host}`);
  console.log(`Port     : ${cfg.port}`);
  console.log(`Database : ${cfg.database}`);
  console.log(`User     : ${cfg.user}\n`);

  try {
    const conn = await mysql.createConnection(cfg);
    console.log('✅ Berhasil connect ke MySQL.');

    const [tables] = await conn.query("SHOW TABLES LIKE 'gadgets'");
    if (tables.length === 0) {
      console.log('❌ Tabel "gadgets" belum ada.');
      console.log('   -> Buka phpMyAdmin, import file database.sql, lalu coba lagi.');
      process.exit(1);
    }
    console.log('✅ Tabel "gadgets" ditemukan.');

    const [rows] = await conn.query('SELECT COUNT(*) AS jumlah FROM gadgets');
    console.log(`✅ Jumlah data gadget saat ini: ${rows[0].jumlah}`);

    console.log('\nSemua siap! Jalankan: npm start');
    await conn.end();
    process.exit(0);
  } catch (err) {
    console.log('❌ Gagal connect ke database.');
    console.log(`   Pesan error: ${err.message}\n`);
    if (err.code === 'ER_BAD_DB_ERROR') {
      console.log('   -> Database "gadget_inventory" belum dibuat. Import database.sql lewat phpMyAdmin dulu.');
    } else if (err.code === 'ECONNREFUSED') {
      console.log('   -> MySQL belum jalan. Nyalakan dulu lewat XAMPP/Laragon (modul MySQL).');
    } else if (err.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('   -> Username/password MySQL di file .env salah. Cek DB_USER dan DB_PASS.');
    }
    process.exit(1);
  }
})();

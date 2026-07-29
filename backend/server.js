require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// pastikan folder uploads ada
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));
app.use('/uploads', express.static(uploadDir));

app.use('/api/gadgets', require('./routes/gadgets'));
app.use('/api/repairs', require('./routes/repairs'));
app.use('/api/cashflow', require('./routes/cashflow'));

// error handler umum, termasuk error dari multer (mis. file terlalu besar/format salah)
app.use((err, req, res, next) => {
  if (err) {
    return res.status(400).json({ error: err.message || 'Terjadi kesalahan pada server' });
  }
  next();
});

const server = app.listen(PORT, () => {
  console.log(`iNext Indonesia - Gadget Inventory berjalan di http://localhost:${PORT}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`❌ Port ${PORT} sudah dipakai aplikasi lain.`);
    console.log(`   -> Ganti PORT di file .env, misalnya PORT=3001, lalu jalankan ulang npm start.`);
  } else {
    console.log('❌ Server gagal jalan:', err.message);
  }
  process.exit(1);
});

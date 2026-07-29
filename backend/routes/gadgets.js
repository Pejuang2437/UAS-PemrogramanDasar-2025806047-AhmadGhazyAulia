const express = require('express');
const router = express.Router();
const pool = require('../db');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `gadget-${req.params.id}-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // maks 5MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) return cb(null, true);
    cb(new Error('Format foto harus JPG, PNG, atau WEBP'));
  },
});

function deletePhotoFile(filename) {
  if (!filename) return;
  const filePath = path.join(uploadDir, filename);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
}

const BASE_SELECT = `
  SELECT
    g.*,
    COALESCE(r.total_repair, 0) AS total_repair,
    CASE
      WHEN g.status = 'terjual' AND g.selling_price IS NOT NULL
      THEN g.selling_price - g.purchase_price - COALESCE(r.total_repair, 0)
      ELSE NULL
    END AS net_profit
  FROM gadgets g
  LEFT JOIN (
    SELECT gadget_id, SUM(cost) AS total_repair
    FROM repairs
    GROUP BY gadget_id
  ) r ON r.gadget_id = g.id
`;

// GET /api/gadgets  -> daftar semua gadget
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(BASE_SELECT + ' ORDER BY g.created_at DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Gagal memuat data: ' + err.message });
  }
});

// GET /api/gadgets/:id -> detail satu gadget + daftar perbaikannya
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(BASE_SELECT + ' WHERE g.id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Gadget tidak ditemukan' });

    const [repairs] = await pool.query(
      'SELECT * FROM repairs WHERE gadget_id = ? ORDER BY repair_date ASC, id ASC',
      [req.params.id]
    );
    res.json({ ...rows[0], repairs });
  } catch (err) {
    res.status(500).json({ error: 'Gagal memuat data: ' + err.message });
  }
});

// POST /api/gadgets -> tambah gadget baru
router.post('/', async (req, res) => {
  const d = req.body;
  if (!d.name || !d.purchase_date || d.purchase_price === undefined) {
    return res.status(400).json({ error: 'Nama, tanggal beli, dan harga beli wajib diisi' });
  }
  try {
    const [result] = await pool.query(
      `INSERT INTO gadgets
        (name, category, brand, condition_status, purchase_price, selling_price, status, purchase_date, sold_date, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        d.name,
        d.category || 'Lainnya',
        d.brand || null,
        d.condition_status || 'bekas',
        d.purchase_price,
        d.selling_price ?? null,
        d.status || 'ready',
        d.purchase_date,
        d.sold_date || null,
        d.notes || null,
      ]
    );
    res.json({ id: result.insertId, message: 'Gadget berhasil ditambahkan' });
  } catch (err) {
    res.status(500).json({ error: 'Gagal menyimpan: ' + err.message });
  }
});

// PUT /api/gadgets/:id -> ubah gadget
router.put('/:id', async (req, res) => {
  const d = req.body;
  try {
    await pool.query(
      `UPDATE gadgets SET
        name = ?, category = ?, brand = ?, condition_status = ?,
        purchase_price = ?, selling_price = ?, status = ?,
        purchase_date = ?, sold_date = ?, notes = ?
       WHERE id = ?`,
      [
        d.name,
        d.category || 'Lainnya',
        d.brand || null,
        d.condition_status || 'bekas',
        d.purchase_price,
        d.selling_price ?? null,
        d.status || 'ready',
        d.purchase_date,
        d.sold_date || null,
        d.notes || null,
        req.params.id,
      ]
    );
    res.json({ message: 'Gadget berhasil diperbarui' });
  } catch (err) {
    res.status(500).json({ error: 'Gagal memperbarui: ' + err.message });
  }
});

// DELETE /api/gadgets/:id -> hapus gadget (repair ikut terhapus via ON DELETE CASCADE)
router.delete('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT photo FROM gadgets WHERE id = ?', [req.params.id]);
    await pool.query('DELETE FROM gadgets WHERE id = ?', [req.params.id]);
    if (rows.length > 0) deletePhotoFile(rows[0].photo);
    res.json({ message: 'Gadget berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ error: 'Gagal menghapus: ' + err.message });
  }
});

// POST /api/gadgets/:id/photo -> unggah / ganti foto unit
router.post('/:id/photo', (req, res) => {
  upload.single('photo')(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'File foto wajib diunggah' });

    try {
      const [rows] = await pool.query('SELECT photo FROM gadgets WHERE id = ?', [req.params.id]);
      if (rows.length === 0) {
        deletePhotoFile(req.file.filename);
        return res.status(404).json({ error: 'Gadget tidak ditemukan' });
      }
      await pool.query('UPDATE gadgets SET photo = ? WHERE id = ?', [req.file.filename, req.params.id]);
      deletePhotoFile(rows[0].photo); // hapus foto lama kalau ada
      res.json({ message: 'Foto berhasil diunggah', photo: req.file.filename });
    } catch (dbErr) {
      deletePhotoFile(req.file.filename);
      res.status(500).json({ error: 'Gagal menyimpan foto: ' + dbErr.message });
    }
  });
});

// DELETE /api/gadgets/:id/photo -> hapus foto unit
router.delete('/:id/photo', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT photo FROM gadgets WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Gadget tidak ditemukan' });
    deletePhotoFile(rows[0].photo);
    await pool.query('UPDATE gadgets SET photo = NULL WHERE id = ?', [req.params.id]);
    res.json({ message: 'Foto dihapus' });
  } catch (err) {
    res.status(500).json({ error: 'Gagal menghapus foto: ' + err.message });
  }
});

module.exports = router;

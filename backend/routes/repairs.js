const express = require('express');
const router = express.Router();
const pool = require('../db');

// GET /api/repairs?gadget_id=1
router.get('/', async (req, res) => {
  const { gadget_id } = req.query;
  if (!gadget_id) return res.status(400).json({ error: 'gadget_id wajib disertakan' });
  try {
    const [rows] = await pool.query(
      'SELECT * FROM repairs WHERE gadget_id = ? ORDER BY repair_date ASC, id ASC',
      [gadget_id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Gagal memuat data: ' + err.message });
  }
});

// POST /api/repairs -> tambah catatan perbaikan
router.post('/', async (req, res) => {
  const d = req.body;
  if (!d.gadget_id || !d.description || d.cost === undefined || !d.repair_date) {
    return res.status(400).json({ error: 'gadget_id, deskripsi, biaya, dan tanggal wajib diisi' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO repairs (gadget_id, description, cost, repair_date) VALUES (?, ?, ?, ?)',
      [d.gadget_id, d.description, d.cost, d.repair_date]
    );
    res.json({ id: result.insertId, message: 'Biaya perbaikan ditambahkan' });
  } catch (err) {
    res.status(500).json({ error: 'Gagal menyimpan: ' + err.message });
  }
});

// DELETE /api/repairs/:id
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM repairs WHERE id = ?', [req.params.id]);
    res.json({ message: 'Data perbaikan dihapus' });
  } catch (err) {
    res.status(500).json({ error: 'Gagal menghapus: ' + err.message });
  }
});

module.exports = router;

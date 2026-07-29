const express = require('express');
const router = express.Router();
const pool = require('../db');

// GET /api/cashflow -> ringkasan + riwayat transaksi gabungan
router.get('/', async (req, res) => {
  try {
    const [[{ total_purchase }]] = await pool.query(
      "SELECT COALESCE(SUM(purchase_price),0) AS total_purchase FROM gadgets"
    );
    const [[{ total_repair }]] = await pool.query(
      "SELECT COALESCE(SUM(cost),0) AS total_repair FROM repairs"
    );
    const [[{ total_sales }]] = await pool.query(
      "SELECT COALESCE(SUM(selling_price),0) AS total_sales FROM gadgets WHERE status = 'terjual'"
    );
    const [[soldStats]] = await pool.query(`
      SELECT
        COALESCE(SUM(g.selling_price - g.purchase_price - COALESCE(r.total_repair,0)), 0) AS net_profit,
        COUNT(*) AS sold_count
      FROM gadgets g
      LEFT JOIN (SELECT gadget_id, SUM(cost) AS total_repair FROM repairs GROUP BY gadget_id) r
        ON r.gadget_id = g.id
      WHERE g.status = 'terjual'
    `);
    const [[counts]] = await pool.query(`
      SELECT
        SUM(status = 'ready') AS ready,
        SUM(status = 'perbaikan') AS perbaikan,
        SUM(status = 'terjual') AS terjual,
        SUM(status = 'ditahan') AS ditahan,
        COUNT(*) AS total
      FROM gadgets
    `);
    const [[{ capital_on_hand }]] = await pool.query(`
      SELECT COALESCE(SUM(g.purchase_price + COALESCE(r.total_repair,0)), 0) AS capital_on_hand
      FROM gadgets g
      LEFT JOIN (SELECT gadget_id, SUM(cost) AS total_repair FROM repairs GROUP BY gadget_id) r
        ON r.gadget_id = g.id
      WHERE g.status != 'terjual'
    `);

    const [purchases] = await pool.query(
      'SELECT id, name, purchase_price, purchase_date FROM gadgets ORDER BY purchase_date DESC'
    );
    const [repairs] = await pool.query(`
      SELECT r.id, r.description, r.cost, r.repair_date, g.name AS gadget_name, g.id AS gadget_id
      FROM repairs r JOIN gadgets g ON g.id = r.gadget_id
      ORDER BY r.repair_date DESC
    `);
    const [sales] = await pool.query(`
      SELECT id, name, selling_price, sold_date
      FROM gadgets WHERE status = 'terjual' AND sold_date IS NOT NULL
      ORDER BY sold_date DESC
    `);

    const transactions = [
      ...purchases.map(p => ({
        type: 'pembelian',
        label: `Beli: ${p.name}`,
        amount: -1 * p.purchase_price,
        date: p.purchase_date,
        gadget_id: p.id,
      })),
      ...repairs.map(r => ({
        type: 'perbaikan',
        label: `Servis (${r.gadget_name}): ${r.description}`,
        amount: -1 * r.cost,
        date: r.repair_date,
        gadget_id: r.gadget_id,
      })),
      ...sales.map(s => ({
        type: 'penjualan',
        label: `Jual: ${s.name}`,
        amount: s.selling_price,
        date: s.sold_date,
        gadget_id: s.id,
      })),
    ].sort((a, b) => new Date(b.date) - new Date(a.date));

    res.json({
      summary: {
        total_purchase,
        total_repair,
        total_sales,
        net_profit: soldStats.net_profit,
        sold_count: soldStats.sold_count,
        capital_on_hand,
        ready: counts.ready || 0,
        perbaikan: counts.perbaikan || 0,
        terjual: counts.terjual || 0,
        ditahan: counts.ditahan || 0,
        total_items: counts.total || 0,
      },
      transactions,
    });
  } catch (err) {
    res.status(500).json({ error: 'Gagal memuat cashflow: ' + err.message });
  }
});

module.exports = router;

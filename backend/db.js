require('dotenv').config();
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'gadget_inventory',
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true, // supaya kolom DECIMAL dikembalikan sebagai number, bukan string
});

module.exports = pool;

-- =========================================================
-- GADGET INVENTORY - Struktur Database
-- Cara pakai di phpMyAdmin:
-- 1. Buat database baru bernama "gadget_inventory" (atau import langsung, script ini sudah membuat databasenya)
-- 2. Buka tab "Import", pilih file ini, klik "Go"
--
-- SUDAH PERNAH IMPORT SEBELUMNYA & TIDAK MAU HAPUS DATA?
-- Cukup jalankan satu baris ini saja di tab "SQL" phpMyAdmin untuk menambah fitur foto:
--   ALTER TABLE gadgets ADD COLUMN photo VARCHAR(255) DEFAULT NULL AFTER notes;
-- =========================================================

CREATE DATABASE IF NOT EXISTS gadget_inventory
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE gadget_inventory;

-- Tabel utama: data gadget/barang
CREATE TABLE IF NOT EXISTS gadgets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  category VARCHAR(60) NOT NULL DEFAULT 'Lainnya',
  brand VARCHAR(60) DEFAULT NULL,
  condition_status ENUM('baru','bekas','minus') NOT NULL DEFAULT 'bekas',
  purchase_price DECIMAL(14,2) NOT NULL DEFAULT 0,
  selling_price DECIMAL(14,2) DEFAULT NULL,
  status ENUM('ready','perbaikan','terjual','ditahan') NOT NULL DEFAULT 'ready',
  purchase_date DATE NOT NULL,
  sold_date DATE DEFAULT NULL,
  notes TEXT,
  photo VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tabel biaya perbaikan (satu gadget bisa punya banyak baris perbaikan)
CREATE TABLE IF NOT EXISTS repairs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  gadget_id INT NOT NULL,
  description VARCHAR(200) NOT NULL,
  cost DECIMAL(14,2) NOT NULL DEFAULT 0,
  repair_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_repairs_gadget FOREIGN KEY (gadget_id)
    REFERENCES gadgets(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Contoh data (boleh dihapus)
INSERT INTO gadgets (name, category, brand, condition_status, purchase_price, selling_price, status, purchase_date, sold_date, notes) VALUES
('iPhone 12 128GB', 'Smartphone', 'Apple', 'bekas', 5800000, 7200000, 'terjual', '2026-05-10', '2026-06-02', 'Batre 89%, mulus'),
('ASUS ROG Strix G15', 'Laptop', 'ASUS', 'bekas', 9500000, NULL, 'perbaikan', '2026-06-20', NULL, 'Sedang repaste + cleaning'),
('Samsung Galaxy Tab S6', 'Tablet', 'Samsung', 'minus', 2200000, NULL, 'ditahan', '2026-07-01', NULL, 'Layar retak, cek dulu spare part'),
('Xiaomi Redmi Note 12', 'Smartphone', 'Xiaomi', 'bekas', 1750000, NULL, 'ready', '2026-07-15', NULL, 'Siap dijual, kondisi mulus');

INSERT INTO repairs (gadget_id, description, cost, repair_date) VALUES
(1, 'Ganti baterai', 250000, '2026-05-15'),
(1, 'Poles casing', 50000, '2026-05-16'),
(2, 'Repaste + cleaning', 150000, '2026-06-22');

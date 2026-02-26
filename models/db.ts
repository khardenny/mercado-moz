import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database(path.join(__dirname, '../marketplace.db'));

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    phone TEXT,
    province TEXT,
    is_admin INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    seller_id INTEGER,
    title TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    location TEXT NOT NULL,
    image_url TEXT,
    is_sponsored INTEGER DEFAULT 0,
    whatsapp_number TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (seller_id) REFERENCES users (id)
  );
`);

// Migration: Add status column if it doesn't exist (for existing databases)
const tableInfo = db.prepare("PRAGMA table_info(products)").all() as any[];
const hasStatus = tableInfo.some(col => col.name === 'status');
if (!hasStatus) {
  db.exec("ALTER TABLE products ADD COLUMN status TEXT DEFAULT 'pending'");
}

// Add sample data if empty
const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as any;
console.log(`Usuários no banco: ${userCount.count}`);
if (userCount.count === 0) {
  console.log('Inicializando banco de dados...');
  // Hash for "password"
  const pass = bcrypt.hashSync('password', 10);
  db.prepare('INSERT INTO users (name, email, password, phone, province, is_admin) VALUES (?, ?, ?, ?, ?, ?)').run(
    'Admin Mercado Moz', 'admin@mercadomoz.co.mz', pass, '258840000000', 'Maputo', 1
  );
}

// Clear products table as requested
db.prepare('DELETE FROM products').run();
console.log('Produtos removidos da página conforme solicitado.');

export default db;

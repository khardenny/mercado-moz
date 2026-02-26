import express from 'express';
import db from '../models/db.js';
import jwt from 'jsonwebtoken';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'mercado-moz-secret-key';

// Middleware to verify token
const authenticate = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.split(' ')[1] || req.cookies.token;
  if (!token) return res.status(401).json({ error: 'Não autorizado' });
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Token inválido' });
  }
};

// Middleware to verify admin
const authenticateAdmin = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.split(' ')[1] || req.cookies.token;
  if (!token) return res.status(401).json({ error: 'Não autorizado' });
  
  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    if (!decoded.is_admin) return res.status(403).json({ error: 'Acesso negado' });
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Token inválido' });
  }
};

// Get all products with filters (Public)
router.get('/', (req, res) => {
  const { province, search, sponsored } = req.query;
  let query = "SELECT p.*, u.name as seller_name FROM products p JOIN users u ON p.seller_id = u.id WHERE p.status = 'approved'";
  const params: any[] = [];

  if (province) {
    query += ' AND p.location = ?';
    params.push(province);
  }

  if (search) {
    query += ' AND (p.title LIKE ? OR p.description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  if (sponsored === 'true') {
    query += ' AND p.is_sponsored = 1';
  }

  query += ' ORDER BY p.is_sponsored DESC, p.created_at DESC';
  
  const products = db.prepare(query).all(...params);
  res.json(products);
});

// Get all products for Admin (Admin only)
router.get('/admin/all', authenticateAdmin, (req, res) => {
  const products = db.prepare('SELECT p.*, u.name as seller_name FROM products p JOIN users u ON p.seller_id = u.id ORDER BY p.created_at DESC').all();
  res.json(products);
});

// Update product status (Admin only)
router.patch('/:id/status', authenticateAdmin, (req, res) => {
  const { status } = req.body; // 'approved', 'rejected', 'pending'
  try {
    db.prepare('UPDATE products SET status = ? WHERE id = ?').run(status, req.params.id);
    res.json({ message: `Produto ${status} com sucesso` });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar status do produto' });
  }
});

// Create product (Default status: pending)
router.post('/', authenticate, (req: any, res) => {
  const { title, description, price, location, image_url, whatsapp_number, is_sponsored } = req.body;
  const seller_id = req.user.id;
  
  // Admins can auto-approve their own products
  const status = req.user.is_admin ? 'approved' : 'pending';

  try {
    const stmt = db.prepare(`
      INSERT INTO products (seller_id, title, description, price, location, image_url, whatsapp_number, is_sponsored, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(seller_id, title, description, price, location, image_url, whatsapp_number, is_sponsored ? 1 : 0, status);
    res.status(201).json({ id: info.lastInsertRowid, message: 'Produto enviado para aprovação' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao publicar produto' });
  }
});

// Get products by seller
router.get('/seller/:id', (req, res) => {
  const products = db.prepare('SELECT * FROM products WHERE seller_id = ? ORDER BY created_at DESC').all(req.params.id);
  res.json(products);
});

export default router;

import express from 'express';
import db from '../models/db.js';
import jwt from 'jsonwebtoken';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'mercado-moz-secret-key';

// Middleware to verify admin
const authenticateAdmin = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.split(' ')[1] || req.cookies.token;
  if (!token) return res.status(401).json({ error: 'Não autorizado' });
  
  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    if (!decoded.is_admin) {
      return res.status(403).json({ error: 'Acesso negado: Apenas administradores' });
    }
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Token inválido' });
  }
};

// Get all users (Admin only)
router.get('/', authenticateAdmin, (req, res) => {
  const users = db.prepare('SELECT id, name, email, phone, province, is_admin, created_at FROM users ORDER BY created_at DESC').all();
  res.json(users);
});

// Get single user (Admin only)
router.get('/:id', authenticateAdmin, (req, res) => {
  const user = db.prepare('SELECT id, name, email, phone, province, is_admin, created_at FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });
  res.json(user);
});

// Delete user (Admin only)
router.delete('/:id', authenticateAdmin, (req, res) => {
  try {
    db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
    res.json({ message: 'Usuário removido com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao remover usuário' });
  }
});

export default router;

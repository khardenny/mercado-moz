import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../models/db.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'mercado-moz-secret-key';

router.post('/register', (req, res) => {
  const { name, email, password, phone, province } = req.body;
  
  try {
    const hashedPassword = bcrypt.hashSync(password, 10);
    const stmt = db.prepare('INSERT INTO users (name, email, password, phone, province) VALUES (?, ?, ?, ?, ?)');
    const info = stmt.run(name, email, hashedPassword, phone, province);
    
    res.status(201).json({ id: info.lastInsertRowid, message: 'Usuário registrado com sucesso' });
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: 'Email já está em uso' });
    }
    res.status(500).json({ error: 'Erro ao registrar usuário' });
  }
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  console.log(`Tentativa de login para: ${email}`);
  
  try {
    const user: any = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    
    if (!user) {
      console.log('Usuário não encontrado');
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    if (!bcrypt.compareSync(password, user.password)) {
      console.log('Senha incorreta');
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }
    
    const token = jwt.sign({ id: user.id, email: user.email, is_admin: user.is_admin }, JWT_SECRET, { expiresIn: '24h' });
    
    console.log('Login bem-sucedido');
    res.json({ 
      token, 
      user: { 
        id: user.id, 
        name: user.name, 
        email: user.email, 
        province: user.province,
        is_admin: user.is_admin 
      } 
    });
  } catch (err) {
    console.error('Erro no login:', err);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

export default router;

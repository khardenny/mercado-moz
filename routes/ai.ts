import express from 'express';
import * as gemini from '../src/services/geminiService.js';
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

router.post('/analyze', authenticate, async (req, res) => {
  const { image, mimeType } = req.body;
  try {
    const analysis = await gemini.analyzeImage(image, mimeType);
    res.json(analysis);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/generate', authenticate, async (req, res) => {
  const { prompt, aspectRatio } = req.body;
  try {
    const imageUrl = await gemini.generateProductImage(prompt, aspectRatio);
    res.json({ imageUrl });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/edit', authenticate, async (req, res) => {
  const { image, mimeType, prompt } = req.body;
  try {
    const imageUrl = await gemini.editProductImage(image, mimeType, prompt);
    res.json({ imageUrl });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/nearby', async (req, res) => {
  const { query, lat, lng } = req.body;
  try {
    const results = await gemini.searchNearbySellers(query, lat, lng);
    res.json(results);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

const router = require('express').Router();
const db = require('../database');
const { authMiddleware, requireRole } = require('../middleware');

// ===== CATEGORIES =====

// GET /api/categories
router.get('/categories', authMiddleware, (req, res) => {
  res.json(db.get('categories').value());
});

// POST /api/categories
router.post('/categories', authMiddleware, requireRole('admin'), (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Введите название' });
  const newCat = { id: Date.now(), name };
  db.get('categories').push(newCat).write();
  res.status(201).json(newCat);
});

// PUT /api/categories/:id
router.put('/categories/:id', authMiddleware, requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  const { name } = req.body;
  db.get('categories').find({ id }).assign({ name }).write();
  res.json({ id, name });
});

// DELETE /api/categories/:id
router.delete('/categories/:id', authMiddleware, requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  db.get('categories').remove({ id }).write();
  res.json({ success: true });
});

// ===== TAGS =====

// GET /api/tags
router.get('/tags', authMiddleware, (req, res) => {
  res.json(db.get('tags').value());
});

// POST /api/tags
router.post('/tags', authMiddleware, requireRole('admin'), (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Введите название' });
  const newTag = { id: Date.now(), name };
  db.get('tags').push(newTag).write();
  res.status(201).json(newTag);
});

// DELETE /api/tags/:id
router.delete('/tags/:id', authMiddleware, requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  db.get('tags').remove({ id }).write();
  // Remove tag from all articles
  db.get('articles').each(a => {
    a.tagIds = (a.tagIds || []).filter(tid => tid !== id);
  }).write();
  res.json({ success: true });
});

module.exports = router;

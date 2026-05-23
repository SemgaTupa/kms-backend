const router = require('express').Router();
const db = require('../database');
const { authMiddleware } = require('../middleware');

// GET /api/favorites — current user's favorites
router.get('/', authMiddleware, (req, res) => {
  const userId = req.user.id;
  const favIds = db.get('favorites').filter({ userId }).map('articleId').value();
  const articles = db.get('articles').filter(a => favIds.includes(a.id) && a.status === 'published').value();
  const categories = db.get('categories').value();
  const result = articles.map(a => ({
    ...a,
    categoryName: categories.find(c => c.id === a.categoryId)?.name || '',
  }));
  res.json(result);
});

// POST /api/favorites/:articleId — add to favorites
router.post('/:articleId', authMiddleware, (req, res) => {
  const userId = req.user.id;
  const articleId = Number(req.params.articleId);
  const exists = db.get('favorites').find({ userId, articleId }).value();
  if (exists) return res.status(400).json({ error: 'Уже в избранном' });
  db.get('favorites').push({ userId, articleId }).write();
  res.status(201).json({ success: true });
});

// DELETE /api/favorites/:articleId — remove from favorites
router.delete('/:articleId', authMiddleware, (req, res) => {
  const userId = req.user.id;
  const articleId = Number(req.params.articleId);
  db.get('favorites').remove({ userId, articleId }).write();
  res.json({ success: true });
});

// GET /api/favorites/:articleId/check
router.get('/:articleId/check', authMiddleware, (req, res) => {
  const userId = req.user.id;
  const articleId = Number(req.params.articleId);
  const exists = !!db.get('favorites').find({ userId, articleId }).value();
  res.json({ isFavorite: exists });
});

module.exports = router;

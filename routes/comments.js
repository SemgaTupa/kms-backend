const router = require('express').Router();
const db = require('../database');
const { authMiddleware, requireRole } = require('../middleware');

// GET /api/comments?articleId=x
router.get('/', authMiddleware, (req, res) => {
  const { articleId } = req.query;
  let comments = db.get('comments').value();
  if (articleId) comments = comments.filter(c => c.articleId === Number(articleId));

  const users = db.get('users').value();
  const result = comments.map(c => ({
    ...c,
    authorName: users.find(u => u.id === c.authorId)?.username || '',
  }));
  res.json(result);
});

// POST /api/comments
router.post('/', authMiddleware, (req, res) => {
  const { articleId, content } = req.body;
  if (!content) return res.status(400).json({ error: 'Введите текст комментария' });

  const newComment = {
    id: Date.now(),
    articleId: Number(articleId),
    authorId: req.user.id,
    content,
    createdAt: new Date().toISOString().split('T')[0],
  };
  db.get('comments').push(newComment).write();
  res.status(201).json({ ...newComment, authorName: req.user.username });
});

// PUT /api/comments/:id
router.put('/:id', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const comment = db.get('comments').find({ id }).value();
  if (!comment) return res.status(404).json({ error: 'Комментарий не найден' });
  if (comment.authorId !== req.user.id) return res.status(403).json({ error: 'Нет доступа' });

  const { content } = req.body;
  db.get('comments').find({ id }).assign({ content }).write();
  res.json({ ...comment, content });
});

// DELETE /api/comments/:id
router.delete('/:id', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const comment = db.get('comments').find({ id }).value();
  if (!comment) return res.status(404).json({ error: 'Комментарий не найден' });

  const canDelete = comment.authorId === req.user.id || req.user.role === 'admin';
  if (!canDelete) return res.status(403).json({ error: 'Нет доступа' });

  db.get('comments').remove({ id }).write();
  res.json({ success: true });
});

module.exports = router;

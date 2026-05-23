const router = require('express').Router();
const db = require('../database');
const { authMiddleware, requireRole } = require('../middleware');

// GET /api/articles
router.get('/', authMiddleware, (req, res) => {
  const { search, categoryId, tagId, status } = req.query;
  let articles = db.get('articles').value();

  // Viewers only see published
  if (req.user.role === 'viewer') {
    articles = articles.filter(a => a.status === 'published');
  } else if (status) {
    articles = articles.filter(a => a.status === status);
  }

  if (search) {
    const q = search.toLowerCase();
    articles = articles.filter(a => a.title.toLowerCase().includes(q) || a.content.toLowerCase().includes(q));
  }
  if (categoryId) articles = articles.filter(a => a.categoryId === Number(categoryId));
  if (tagId) articles = articles.filter(a => a.tagIds.includes(Number(tagId)));

  // Attach author and category names
  const users = db.get('users').value();
  const categories = db.get('categories').value();
  const tags = db.get('tags').value();

  const result = articles.map(a => ({
    ...a,
    authorName: users.find(u => u.id === a.authorId)?.username || '',
    categoryName: categories.find(c => c.id === a.categoryId)?.name || '',
    tagNames: tags.filter(t => a.tagIds.includes(t.id)).map(t => t.name),
  }));

  res.json(result);
});

// GET /api/articles/:id
router.get('/:id', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const article = db.get('articles').find({ id }).value();
  if (!article) return res.status(404).json({ error: 'Статья не найдена' });
  if (article.status !== 'published' && req.user.role === 'viewer') {
    return res.status(403).json({ error: 'Нет доступа' });
  }

  // Increment views
  db.get('articles').find({ id }).assign({ views: (article.views || 0) + 1 }).write();

  const users = db.get('users').value();
  const categories = db.get('categories').value();
  const tags = db.get('tags').value();

  res.json({
    ...article,
    views: (article.views || 0) + 1,
    authorName: users.find(u => u.id === article.authorId)?.username || '',
    categoryName: categories.find(c => c.id === article.categoryId)?.name || '',
    tagNames: tags.filter(t => article.tagIds.includes(t.id)).map(t => t.name),
  });
});

// POST /api/articles
router.post('/', authMiddleware, requireRole('editor', 'admin'), (req, res) => {
  const { title, content, categoryId, tagIds, status } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'Заполните заголовок и содержимое' });

  const newArticle = {
    id: Date.now(),
    title, content,
    categoryId: Number(categoryId) || null,
    tagIds: tagIds || [],
    status: status || 'draft',
    authorId: req.user.id,
    views: 0,
    createdAt: new Date().toISOString().split('T')[0],
    updatedAt: new Date().toISOString().split('T')[0],
  };
  db.get('articles').push(newArticle).write();
  res.status(201).json(newArticle);
});

// PUT /api/articles/:id
router.put('/:id', authMiddleware, requireRole('editor', 'admin'), (req, res) => {
  const id = Number(req.params.id);
  const article = db.get('articles').find({ id }).value();
  if (!article) return res.status(404).json({ error: 'Статья не найдена' });
  if (req.user.role === 'editor' && article.authorId !== req.user.id) {
    return res.status(403).json({ error: 'Нет доступа' });
  }

  const { title, content, categoryId, tagIds, status } = req.body;
  const updated = {
    ...article,
    title: title ?? article.title,
    content: content ?? article.content,
    categoryId: categoryId !== undefined ? Number(categoryId) : article.categoryId,
    tagIds: tagIds ?? article.tagIds,
    status: status ?? article.status,
    updatedAt: new Date().toISOString().split('T')[0],
  };
  db.get('articles').find({ id }).assign(updated).write();
  res.json(updated);
});

// DELETE /api/articles/:id
router.delete('/:id', authMiddleware, requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  const article = db.get('articles').find({ id }).value();
  if (!article) return res.status(404).json({ error: 'Статья не найдена' });
  db.get('articles').remove({ id }).write();
  db.get('comments').remove({ articleId: id }).write();
  db.get('favorites').remove({ articleId: id }).write();
  res.json({ success: true });
});

// PATCH /api/articles/:id/publish
router.patch('/:id/publish', authMiddleware, requireRole('editor', 'admin'), (req, res) => {
  const id = Number(req.params.id);
  db.get('articles').find({ id }).assign({ status: 'published', updatedAt: new Date().toISOString().split('T')[0] }).write();
  res.json({ status: 'published' });
});

// PATCH /api/articles/:id/unpublish
router.patch('/:id/unpublish', authMiddleware, requireRole('editor', 'admin'), (req, res) => {
  const id = Number(req.params.id);
  db.get('articles').find({ id }).assign({ status: 'draft', updatedAt: new Date().toISOString().split('T')[0] }).write();
  res.json({ status: 'draft' });
});

module.exports = router;

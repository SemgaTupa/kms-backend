const router = require('express').Router();
const db = require('../database');
const { authMiddleware } = require('../middleware');

// GET /api/bots — все боты текущего пользователя
router.get('/', authMiddleware, (req, res) => {
  const bots = db.get('bots')
    .filter(b => b.authorId === req.user.id)
    .map(b => ({
      id: b.id,
      name: b.name,
      description: b.description,
      authorId: b.authorId,
      createdAt: b.createdAt,
      updatedAt: b.updatedAt,
      nodeCount: (b.nodes || []).length,
    }))
    .value();
  res.json(bots);
});

// GET /api/bots/:id — получить бота с блоками
router.get('/:id', authMiddleware, (req, res) => {
  const bot = db.get('bots').find({ id: Number(req.params.id) }).value();
  if (!bot) return res.status(404).json({ error: 'Бот не найден' });
  if (bot.authorId !== req.user.id) return res.status(403).json({ error: 'Нет доступа' });
  res.json(bot);
});

// POST /api/bots — создать бота
router.post('/', authMiddleware, (req, res) => {
  const { name, description } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Введите название бота' });

  const startNode = {
    id: 'node-start',
    type: 'startNode',
    position: { x: 100, y: 200 },
    data: { label: 'Старт' },
  };

  const newBot = {
    id: Date.now(),
    name: name.trim(),
    description: description || '',
    authorId: req.user.id,
    nodes: [startNode],
    edges: [],
    createdAt: new Date().toISOString().split('T')[0],
    updatedAt: new Date().toISOString().split('T')[0],
  };

  db.get('bots').push(newBot).write();
  res.status(201).json(newBot);
});

// PUT /api/bots/:id — сохранить сценарий
router.put('/:id', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const bot = db.get('bots').find({ id }).value();
  if (!bot) return res.status(404).json({ error: 'Бот не найден' });
  if (bot.authorId !== req.user.id) return res.status(403).json({ error: 'Нет доступа' });

  const { name, description, nodes, edges } = req.body;
  const updated = {
    ...bot,
    name: name ?? bot.name,
    description: description ?? bot.description,
    nodes: nodes ?? bot.nodes,
    edges: edges ?? bot.edges,
    updatedAt: new Date().toISOString().split('T')[0],
  };

  db.get('bots').find({ id }).assign(updated).write();
  res.json(updated);
});

// DELETE /api/bots/:id — удалить бота
router.delete('/:id', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const bot = db.get('bots').find({ id }).value();
  if (!bot) return res.status(404).json({ error: 'Бот не найден' });
  if (bot.authorId !== req.user.id) return res.status(403).json({ error: 'Нет доступа' });
  db.get('bots').remove({ id }).write();
  res.json({ success: true });
});

module.exports = router;

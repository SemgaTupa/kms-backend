const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../database');
const { authMiddleware, requireRole } = require('../middleware');

// GET /api/users — admin only
router.get('/', authMiddleware, requireRole('admin'), (req, res) => {
  const users = db.get('users').map(u => ({ id: u.id, username: u.username, email: u.email, role: u.role, active: u.active, createdAt: u.createdAt })).value();
  res.json(users);
});

// POST /api/users — admin only
router.post('/', authMiddleware, requireRole('admin'), (req, res) => {
  const { username, email, password, role } = req.body;
  if (!username || !password || !role) return res.status(400).json({ error: 'Заполните все поля' });

  const exists = db.get('users').find({ username }).value();
  if (exists) return res.status(400).json({ error: 'Пользователь уже существует' });

  const newUser = {
    id: Date.now(),
    username, email: email || '',
    password: bcrypt.hashSync(password, 10),
    role, active: true,
    createdAt: new Date().toISOString()
  };
  db.get('users').push(newUser).write();
  const { password: _, ...safeUser } = newUser;
  res.status(201).json(safeUser);
});

// PATCH /api/users/:id/toggle — block/unblock
router.patch('/:id/toggle', authMiddleware, requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) return res.status(400).json({ error: 'Нельзя заблокировать себя' });
  const user = db.get('users').find({ id }).value();
  if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
  db.get('users').find({ id }).assign({ active: !user.active }).write();
  res.json({ active: !user.active });
});

module.exports = router;

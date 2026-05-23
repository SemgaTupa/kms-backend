require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/articles', require('./routes/articles'));
app.use('/api', require('./routes/catalog'));
app.use('/api/comments', require('./routes/comments'));
app.use('/api/favorites', require('./routes/favorites'));

// Stats endpoint
app.get('/api/stats', (req, res) => {
  const db = require('./database');
  res.json({
    articles: db.get('articles').size().value(),
    published: db.get('articles').filter({ status: 'published' }).size().value(),
    users: db.get('users').filter({ active: true }).size().value(),
    comments: db.get('comments').size().value(),
  });
});

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

app.listen(PORT, () => {
  console.log(`KMS Backend запущен на http://localhost:${PORT}`);
});

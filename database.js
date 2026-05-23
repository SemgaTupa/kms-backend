const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const bcrypt = require('bcryptjs');
const path = require('path');

const adapter = new FileSync(path.join(__dirname, 'db.json'));
const db = low(adapter);

// Default data
db.defaults({
  users: [
    { id: 1, username: 'admin', password: bcrypt.hashSync('admin123', 10), role: 'admin', email: 'admin@kms.ru', active: true, createdAt: new Date().toISOString() },
    { id: 2, username: 'editor', password: bcrypt.hashSync('editor123', 10), role: 'editor', email: 'editor@kms.ru', active: true, createdAt: new Date().toISOString() },
    { id: 3, username: 'viewer', password: bcrypt.hashSync('viewer123', 10), role: 'viewer', email: 'viewer@kms.ru', active: true, createdAt: new Date().toISOString() },
  ],
  articles: [],
  categories: [
    { id: 1, name: 'Разработка' },
    { id: 2, name: 'Документация' },
    { id: 3, name: 'Процессы' },
    { id: 4, name: 'Инструменты' },
  ],
  tags: [
    { id: 1, name: 'React' },
    { id: 2, name: 'JavaScript' },
    { id: 3, name: 'Git' },
    { id: 4, name: 'API' },
    { id: 5, name: 'База знаний' },
  ],
  comments: [],
  favorites: [],
  bots: [],
}).write();

module.exports = db;

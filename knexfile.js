const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, 'data');
if (process.env.NODE_ENV !== 'test') {
  fs.mkdirSync(dataDir, { recursive: true });
}

function enableForeignKeys(conn, done) {
  conn.run('PRAGMA foreign_keys = ON', done);
}

module.exports = {
  development: {
    client: 'sqlite3',
    connection: {
      filename: path.join(dataDir, 'dev.sqlite3'),
    },
    useNullAsDefault: true,
    pool: {
      afterCreate: enableForeignKeys,
    },
    migrations: {
      directory: path.join(__dirname, 'src', 'db', 'migrations'),
    },
    seeds: {
      directory: path.join(__dirname, 'src', 'db', 'seeds'),
    },
  },

  test: {
    client: 'sqlite3',
    connection: {
      filename: ':memory:',
    },
    useNullAsDefault: true,
    pool: {
      // Mantiene una única conexión viva para no perder la BD en memoria entre consultas
      min: 1,
      max: 1,
      afterCreate: enableForeignKeys,
    },
    migrations: {
      directory: path.join(__dirname, 'src', 'db', 'migrations'),
    },
    seeds: {
      directory: path.join(__dirname, 'src', 'db', 'seeds'),
    },
  },
};

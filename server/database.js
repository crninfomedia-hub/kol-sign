import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbPath = join(__dirname, 'database.sqlite');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
    initTables();
  }
});

function initTables() {
  db.serialize(() => {
    // Contracts table
    db.run(`
      CREATE TABLE IF NOT EXISTS contracts (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        status TEXT DEFAULT 'draft',
        original_file TEXT,
        signed_file TEXT,
        access_token TEXT UNIQUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Signature fields table
    db.run(`
      CREATE TABLE IF NOT EXISTS signature_fields (
        id TEXT PRIMARY KEY,
        contract_id TEXT,
        page_number INTEGER,
        x REAL,
        y REAL,
        width REAL,
        height REAL,
        type TEXT DEFAULT 'signature',
        signer_name TEXT,
        label TEXT,
        signature_data TEXT,
        signed_at DATETIME,
        FOREIGN KEY (contract_id) REFERENCES contracts(id)
      )
    `);

    // Add label column if it doesn't exist
    db.run(`ALTER TABLE signature_fields ADD COLUMN label TEXT DEFAULT ''`, (err) => {
      // Ignore error if column already exists
    });

    console.log('Database tables initialized');
  });
}

// Promisify database methods for cleaner async/await usage
export const dbAsync = {
  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve({ lastID: this.lastID, changes: this.changes });
      });
    });
  },
  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },
  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }
};

export default db;

import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { drizzle } from 'drizzle-orm/sqlite-proxy';
import * as schema from './schema';

const DB_PATH = process.env.DB_PATH ?? './data/class-assistant.db';
mkdirSync(dirname(DB_PATH), { recursive: true });

const TABLES_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  nickname TEXT,
  avatar TEXT,
  role TEXT NOT NULL DEFAULT 'student',
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS classes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  school TEXT,
  department TEXT,
  grade TEXT,
  invite_code TEXT NOT NULL,
  owner_id INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS class_members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  class_id INTEGER NOT NULL,
  role TEXT NOT NULL,
  joined_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS homework (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  naming_rule TEXT,
  allowed_exts TEXT,
  deadline TEXT,
  created_by INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  homework_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_size INTEGER,
  version INTEGER NOT NULL DEFAULT 1,
  submitted_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS resource_folders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  parent_id INTEGER,
  created_by INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  is_public INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS resource_files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  folder_id INTEGER NOT NULL,
  class_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_size INTEGER,
  file_type TEXT,
  uploaded_by INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  download_count INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS votes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL,
  anonymous INTEGER NOT NULL DEFAULT 0,
  options TEXT NOT NULL,
  deadline TEXT,
  created_by INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS vote_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vote_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  option_indexes TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  content TEXT,
  created_by INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS notification_reads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  notification_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  read_at TEXT NOT NULL
);
`;

const INDEX_SQL = `
CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique ON users(username);
CREATE UNIQUE INDEX IF NOT EXISTS classes_invite_code_unique ON classes(invite_code);
CREATE UNIQUE INDEX IF NOT EXISTS cm_user_class_unique ON class_members(user_id, class_id);
CREATE INDEX IF NOT EXISTS cm_user_id_idx ON class_members(user_id);
CREATE INDEX IF NOT EXISTS cm_class_id_idx ON class_members(class_id);
CREATE INDEX IF NOT EXISTS classes_owner_id_idx ON classes(owner_id);
CREATE INDEX IF NOT EXISTS hw_class_id_idx ON homework(class_id);
CREATE INDEX IF NOT EXISTS hw_created_by_idx ON homework(created_by);
CREATE INDEX IF NOT EXISTS sub_hw_id_idx ON submissions(homework_id);
CREATE INDEX IF NOT EXISTS sub_user_id_idx ON submissions(user_id);
CREATE INDEX IF NOT EXISTS rf_class_id_idx ON resource_folders(class_id);
CREATE INDEX IF NOT EXISTS rf_parent_id_idx ON resource_folders(parent_id);
CREATE INDEX IF NOT EXISTS rf_created_by_idx ON resource_folders(created_by);
CREATE INDEX IF NOT EXISTS rf_file_folder_id_idx ON resource_files(folder_id);
CREATE INDEX IF NOT EXISTS rf_file_class_id_idx ON resource_files(class_id);
CREATE INDEX IF NOT EXISTS rf_file_uploaded_by_idx ON resource_files(uploaded_by);
CREATE INDEX IF NOT EXISTS vote_class_id_idx ON votes(class_id);
CREATE INDEX IF NOT EXISTS vote_created_by_idx ON votes(created_by);
CREATE UNIQUE INDEX IF NOT EXISTS vr_vote_user_unique ON vote_records(vote_id, user_id);
CREATE INDEX IF NOT EXISTS vr_vote_id_idx ON vote_records(vote_id);
CREATE INDEX IF NOT EXISTS vr_user_id_idx ON vote_records(user_id);
CREATE INDEX IF NOT EXISTS nt_class_id_idx ON notifications(class_id);
CREATE INDEX IF NOT EXISTS nt_created_by_idx ON notifications(created_by);
CREATE UNIQUE INDEX IF NOT EXISTS nr_notification_user_unique ON notification_reads(notification_id, user_id);
CREATE INDEX IF NOT EXISTS nr_notification_id_idx ON notification_reads(notification_id);
CREATE INDEX IF NOT EXISTS nr_user_id_idx ON notification_reads(user_id);
`;

function dedupeForUniqueIndexes(sqlite: DatabaseSync) {
  sqlite.exec(`
    DELETE FROM users WHERE id NOT IN (SELECT MIN(id) FROM users GROUP BY username);
    DELETE FROM class_members WHERE id NOT IN (SELECT MIN(id) FROM class_members GROUP BY user_id, class_id);
    DELETE FROM vote_records WHERE id NOT IN (SELECT MIN(id) FROM vote_records GROUP BY vote_id, user_id);
    DELETE FROM notification_reads WHERE id NOT IN (SELECT MIN(id) FROM notification_reads GROUP BY notification_id, user_id);
  `);

  const dupInvites = sqlite
    .prepare(
      `SELECT invite_code AS code FROM classes GROUP BY invite_code HAVING COUNT(*) > 1`,
    )
    .all() as { code: string }[];
  if (dupInvites.length === 0) return;

  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const exists = sqlite.prepare(`SELECT 1 FROM classes WHERE invite_code = ? LIMIT 1`);
  const update = sqlite.prepare(`UPDATE classes SET invite_code = ? WHERE id = ?`);
  const extras = sqlite.prepare(
    `SELECT id FROM classes WHERE invite_code = ? ORDER BY id ASC`,
  );

  for (const { code } of dupInvites) {
    const rows = extras.all(code) as { id: number }[];
    for (const row of rows.slice(1)) {
      let next = '';
      for (let attempt = 0; attempt < 32; attempt++) {
        next = '';
        for (let i = 0; i < 6; i++) next += chars[Math.floor(Math.random() * chars.length)];
        if (!exists.get(next)) break;
      }
      update.run(next, row.id);
    }
  }
}

const globalForDb = globalThis as unknown as { __classAssistantSqlite?: DatabaseSync };
const sqlite = globalForDb.__classAssistantSqlite ?? new DatabaseSync(DB_PATH);

if (!globalForDb.__classAssistantSqlite) {
  globalForDb.__classAssistantSqlite = sqlite;
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec('PRAGMA journal_mode = WAL;');
  sqlite.exec('PRAGMA busy_timeout = 5000;');
  sqlite.exec('PRAGMA synchronous = NORMAL;');
  sqlite.exec(TABLES_SQL);
  dedupeForUniqueIndexes(sqlite);
  sqlite.exec(INDEX_SQL);
}

// Drizzle's sqlite-proxy operates in array-mode: it reads row[columnIndex]
// when mapping results, so the proxy MUST return rows as positional value
// arrays (not objects). `setReturnArrays(true)` makes node:sqlite's
// StatementSync.all()/get() return exactly that shape.
const remoteCallback = async (
  sql: string,
  params: (string | number | bigint | null | Uint8Array)[],
  method: 'run' | 'all' | 'values' | 'get',
) => {
  const stmt = sqlite.prepare(sql);
  stmt.setReturnArrays(true);
  if (method === 'run') {
    const res = stmt.run(...params);
    return {
      rows: [] as unknown[][],
      insertId: res.lastInsertRowid,
      rowsAffected: res.changes,
    };
  }
  if (method === 'all' || method === 'values') {
    return { rows: stmt.all(...params) as unknown as unknown[][] };
  }
  const row = stmt.get(...params) as unknown as unknown[] | undefined;
  return { rows: row === undefined ? [] : [row] };
};

export const db = drizzle(remoteCallback);
export { schema, sqlite };

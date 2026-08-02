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

const globalForDb = globalThis as unknown as { __classAssistantSqlite?: DatabaseSync };
const sqlite = globalForDb.__classAssistantSqlite ?? new DatabaseSync(DB_PATH);

if (!globalForDb.__classAssistantSqlite) {
  globalForDb.__classAssistantSqlite = sqlite;
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec(TABLES_SQL);
}

// Drizzle's sqlite-proxy operates in array-mode: it reads row[columnIndex]
// when mapping results, so the proxy MUST return rows as positional value
// arrays (not objects). `setReturnArrays(true)` makes node:sqlite's
// StatementSync.all()/get() return exactly that shape.
const remoteCallback = async (
  sql: string,
  params: any[],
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

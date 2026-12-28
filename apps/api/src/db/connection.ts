import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/sqlite-proxy';
import * as schema from './schema.js';
import { config } from '../config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export interface DbContext {
  dbPath: string;
  sqlite: DatabaseSync;
  db: ReturnType<typeof drizzle<typeof schema>>;
  close: () => void;
}

export function createDatabase(dbPath: string = config.databaseUrl): DbContext {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const sqlite = new DatabaseSync(dbPath);
  if (dbPath !== ':memory:') {
    sqlite.exec('PRAGMA journal_mode = WAL;');
    sqlite.exec('PRAGMA synchronous = NORMAL;');
    sqlite.exec('PRAGMA busy_timeout = 5000;');
  }
  sqlite.exec('PRAGMA foreign_keys = ON;');

  const db = drizzle(
    async (sql, params, method) => {
      const stmt = sqlite.prepare(sql);
      const bindParams = params as Array<null | number | bigint | string | Uint8Array>;
      if (method === 'run') {
        stmt.run(...bindParams);
        return { rows: [] };
      }

      if (method === 'get') {
        const row = stmt.get(...bindParams) as Record<string, unknown> | undefined;
        return { rows: row ? Object.values(row) : (undefined as unknown as unknown[]) };
      }

      const rows = stmt.all(...bindParams) as Array<Record<string, unknown>>;
      return { rows: rows.map((r) => Object.values(r)) };
    },
    { schema },
  );

  let closed = false;
  return {
    dbPath,
    sqlite,
    db,
    close: () => {
      if (closed) return;
      closed = true;
      if (dbPath !== ':memory:') {
        try {
          sqlite.exec('PRAGMA wal_checkpoint(TRUNCATE);');
        } catch {
          // Best-effort WAL flush on shutdown; SQLite recovers committed WAL frames automatically on reopen
        }
      }
      sqlite.close();
    },
  };
}

export function runMigrations(sqlite: DatabaseSync): void {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      name TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const appliedStmt = sqlite.prepare('SELECT name FROM _migrations');
  const applied = new Set(
    (appliedStmt.all() as Array<{ name: string }>).map((r) => r.name),
  );

  const insertMigration = sqlite.prepare(
    'INSERT INTO _migrations (name, applied_at) VALUES (?, ?)',
  );

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    sqlite.exec('BEGIN');
    try {
      sqlite.exec(sql);
      insertMigration.run(file, new Date().toISOString());
      sqlite.exec('COMMIT');
    } catch (err) {
      sqlite.exec('ROLLBACK');
      throw err;
    }
  }
}

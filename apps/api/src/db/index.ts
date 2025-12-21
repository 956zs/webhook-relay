import { Database } from 'bun:sqlite';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import * as schema from './schema';
import { join } from 'path';
import { mkdirSync } from 'fs';

// Database file path - store in data directory
const DB_PATH = process.env.DATABASE_PATH || join(import.meta.dir, '../../../../data/webhook-relay.db');

// Ensure data directory exists
mkdirSync(join(import.meta.dir, '../../../../data'), { recursive: true });

const sqlite = new Database(DB_PATH);
sqlite.exec('PRAGMA journal_mode = WAL;');
sqlite.exec('PRAGMA foreign_keys = ON;');

export const db = drizzle(sqlite, { schema });
export { schema };

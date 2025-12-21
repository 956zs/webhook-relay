import { db } from './index';
import { sql } from 'drizzle-orm';

/**
 * Initialize database tables
 * Using raw SQL for simplicity instead of drizzle-kit migrations
 */
export async function initializeDatabase(): Promise<void> {
    // Create tables if they don't exist
    db.run(sql`
    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      embed_config TEXT NOT NULL,
      is_builtin INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )
  `);

    db.run(sql`
    CREATE TABLE IF NOT EXISTS endpoints (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      discord_webhook_url TEXT NOT NULL,
      template_id TEXT REFERENCES templates(id) ON DELETE SET NULL,
      secret_token TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      capture_mode INTEGER NOT NULL DEFAULT 0,
      captured_payload TEXT,
      created_at INTEGER NOT NULL DEFAULT (unixepoch()),
      updated_at INTEGER NOT NULL DEFAULT (unixepoch())
    )
  `);

    db.run(sql`
    CREATE TABLE IF NOT EXISTS logs (
      id TEXT PRIMARY KEY,
      endpoint_id TEXT NOT NULL REFERENCES endpoints(id) ON DELETE CASCADE,
      request_body TEXT NOT NULL,
      transformed_payload TEXT,
      status TEXT NOT NULL CHECK (status IN ('success', 'failed', 'pending', 'captured')),
      error_message TEXT,
      response_status INTEGER,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )
  `);

    db.run(sql`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);

    // Create indexes
    db.run(sql`CREATE INDEX IF NOT EXISTS idx_endpoints_slug ON endpoints(slug)`);
    db.run(sql`CREATE INDEX IF NOT EXISTS idx_logs_endpoint_id ON logs(endpoint_id)`);
    db.run(sql`CREATE INDEX IF NOT EXISTS idx_logs_created_at ON logs(created_at)`);
    db.run(sql`CREATE INDEX IF NOT EXISTS idx_logs_status ON logs(status)`);

    console.log('✅ Database initialized');
}

import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

// Endpoints - 每個 endpoint 是一個接收點
export const endpoints = sqliteTable('endpoints', {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    discordWebhookUrl: text('discord_webhook_url').notNull(),
    templateId: text('template_id').references(() => templates.id, { onDelete: 'set null' }),
    secretToken: text('secret_token'),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    captureMode: integer('capture_mode', { mode: 'boolean' }).notNull().default(false),
    capturedPayload: text('captured_payload'), // JSON string of first captured payload
    // Event-based template routing
    eventTemplates: text('event_templates'), // JSON: {"POST_CREATE": "template-id", ...}
    ignoredEvents: text('ignored_events'), // JSON array: ["POST_DELETE", "health_check"]
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// Templates - 轉換模板
export const templates = sqliteTable('templates', {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    eventType: text('event_type'), // Optional: associated event type (e.g., "push", "issues.opened")
    embedConfig: text('embed_config').notNull(), // JSON string of EmbedConfig
    isBuiltin: integer('is_builtin', { mode: 'boolean' }).notNull().default(false),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// Logs - 請求紀錄
export const logs = sqliteTable('logs', {
    id: text('id').primaryKey(),
    endpointId: text('endpoint_id').notNull().references(() => endpoints.id, { onDelete: 'cascade' }),
    requestBody: text('request_body').notNull(), // JSON string
    requestHeaders: text('request_headers'), // JSON string of incoming headers
    transformedPayload: text('transformed_payload'), // JSON string
    status: text('status', { enum: ['success', 'failed', 'pending', 'captured'] }).notNull(),
    errorMessage: text('error_message'),
    responseStatus: integer('response_status'),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// Settings - Admin 設定
export const settings = sqliteTable('settings', {
    key: text('key').primaryKey(),
    value: text('value').notNull(),
});

// Type exports for queries
export type EndpointRow = typeof endpoints.$inferSelect;
export type NewEndpoint = typeof endpoints.$inferInsert;
export type TemplateRow = typeof templates.$inferSelect;
export type NewTemplate = typeof templates.$inferInsert;
export type LogRow = typeof logs.$inferSelect;
export type NewLog = typeof logs.$inferInsert;
export type SettingRow = typeof settings.$inferSelect;

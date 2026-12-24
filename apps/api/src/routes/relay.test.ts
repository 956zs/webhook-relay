import { afterAll, beforeAll, expect, test } from 'bun:test';
import { Elysia } from 'elysia';

process.env.DATABASE_PATH = ':memory:';

const { db, schema } = await import('../db');
const { initializeDatabase } = await import('../db/migrate');
const { createSession } = await import('../services/auth');
const { hookRoutes } = await import('./hook');
const { logRoutes } = await import('./logs');
const { templateRoutes } = await import('./templates');
const { endpointRoutes } = await import('./endpoints');

const app = new Elysia().use(endpointRoutes).use(templateRoutes).use(logRoutes).use(hookRoutes);

const sent: Array<Record<string, any>> = [];
const discord = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    async fetch(request) {
        sent.push(await request.json() as Record<string, any>);
        return new Response(null, { status: 204 });
    },
});

let cookie = '';
const ask = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const response = await app.handle(new Request(`http://localhost${path}`, {
        method,
        headers: { 'content-type': 'application/json', cookie, ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
    }));
    return await response.json() as Record<string, any>;
};

beforeAll(async () => {
    await initializeDatabase();
    cookie = `session=${createSession()}`;
});
afterAll(() => discord.stop(true));

test('a template keeps its event type', async () => {
    const created = await ask('POST', '/api/templates', { name: 'Push', eventType: 'push', embedConfig: '{}' });
    expect(created.data.eventType).toBe('push');
    const updated = await ask('PUT', `/api/templates/${created.data.id}`, { eventType: 'release' });
    expect(updated.data.eventType).toBe('release');
    const plain = await ask('POST', '/api/templates', { name: 'Plain', embedConfig: '{}' });
    expect(plain.data.eventType).toBeNull();
});

test('a retry passes the secret check and keeps the event', async () => {
    const template = (title: string) => ({ id: title, name: title, embedConfig: JSON.stringify({ title }) });
    await db.insert(schema.templates).values([template('default'), template('{{commits[0].message}} by {{commits.1.author}}')]);
    await db.insert(schema.endpoints).values({
        id: 'git',
        name: 'git',
        slug: 'git',
        discordWebhookUrl: `http://127.0.0.1:${discord.port}/`,
        secretToken: 'winter',
        templateId: 'default',
        eventTemplates: JSON.stringify({ push: '{{commits[0].message}} by {{commits.1.author}}' }),
    });
    const body = { commits: [{ message: 'fix' }, { author: 'Lin' }] };

    const refused = await ask('POST', '/hook/git', body, { 'x-webhook-event': 'push' });
    expect(refused).toMatchObject({ success: false, error: 'Invalid secret token' });

    const first = await ask('POST', '/hook/git', body, { 'x-webhook-event': 'push', 'x-webhook-secret': 'winter' });
    const again = await ask('POST', `/api/logs/${first.logId}/retry`);
    expect(again.success).toBe(true);
    expect(sent.map((message) => message.embeds[0].title)).toEqual(['fix by Lin', 'fix by Lin']);
});

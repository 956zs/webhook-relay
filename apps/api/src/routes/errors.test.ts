import { beforeAll, expect, test } from 'bun:test';

process.env.DATABASE_PATH = ':memory:';

const { app } = await import('../app');
const { initializeDatabase } = await import('../db/migrate');
const { createSession } = await import('../services/auth');

const cookie = `session=${createSession()}`;
const endpoint = { name: 'Errors', slug: 'errors', discordWebhookUrl: 'http://127.0.0.1:9/' };

async function call(method: string, path: string, body?: unknown): Promise<{ status: number; text: string }> {
    const response = await app.handle(new Request(`http://localhost${path}`, {
        method,
        headers: body === undefined ? { cookie } : { 'content-type': 'application/json', cookie },
        body: body === undefined ? undefined : JSON.stringify(body),
    }));
    return { status: response.status, text: await response.text() };
}

beforeAll(async () => {
    await initializeDatabase();
    expect((await call('POST', '/api/endpoints', endpoint)).status).toBe(200);
});

test('a webhook without a body is refused, and says why', async () => {
    const { status, text } = await call('POST', '/hook/errors');
    expect(status).toBe(400);
    expect(JSON.parse(text)).toEqual({ success: false, error: 'Missing body' });
});

test.each([
    ['a slug that is taken', endpoint],
    ['a template that does not exist', { ...endpoint, slug: 'other', templateId: 'nobody' }],
])('an error of the database stays inside: %s', async (_, body) => {
    const { status, text } = await call('POST', '/api/endpoints', body);
    expect(status).toBe(500);
    expect(JSON.parse(text)).toEqual({ success: false, error: 'Internal error' });
});

test('other errors keep their answers', async () => {
    expect((await call('GET', '/nowhere')).status).toBe(404);
    expect((await call('POST', '/api/auth/login', {})).status).toBe(422);
});

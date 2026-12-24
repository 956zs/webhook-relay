import { beforeAll, expect, test } from 'bun:test';
import { Elysia } from 'elysia';

process.env.DATABASE_PATH = ':memory:';

const { initializeDatabase } = await import('../db/migrate');
const { createSession } = await import('../services/auth');
const { endpointRoutes } = await import('./endpoints');
const { hookRoutes } = await import('./hook');
const { logRoutes } = await import('./logs');
const { templateRoutes } = await import('./templates');

const app = new Elysia().use(endpointRoutes).use(templateRoutes).use(logRoutes).use(hookRoutes);

beforeAll(initializeDatabase);

test.each([
    ['GET', '/api/endpoints'], ['POST', '/api/endpoints'], ['GET', '/api/endpoints/git'], ['PUT', '/api/endpoints/git'], ['DELETE', '/api/endpoints/git'],
    ['GET', '/api/templates'], ['POST', '/api/templates'], ['GET', '/api/templates/default'], ['PUT', '/api/templates/default'], ['DELETE', '/api/templates/default'],
    ['GET', '/api/logs'], ['GET', '/api/logs/any'], ['DELETE', '/api/logs/any'], ['POST', '/api/logs/any/retry'], ['DELETE', '/api/logs'],
])('%s %s needs a login', async (method, path) => {
    const body = method === 'POST' || method === 'PUT' ? { name: 'x', slug: 'x', discordWebhookUrl: 'http://127.0.0.1/', embedConfig: '{}' } : undefined;
    for (const wrong of ['', 'session=made-up']) {
        const response = await app.handle(new Request(`http://localhost${path}`, {
            method,
            headers: { 'content-type': 'application/json', cookie: wrong },
            body: body && JSON.stringify(body),
        }));
        expect(response.status).toBe(401);
        expect(await response.json()).toEqual({ success: false, error: 'Not authenticated' });
    }
});

test('a webhook needs no login', async () => {
    const response = await app.handle(new Request('http://localhost/hook/nobody', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }));
    expect(response.status).toBe(404);
});

test.each(['/api/endpoints', '/api/templates', '/api/logs'])('%s answers after a login', async (path) => {
    const response = await app.handle(new Request(`http://localhost${path}`, { headers: { cookie: `session=${createSession()}` } }));
    expect(response.status).toBe(200);
});

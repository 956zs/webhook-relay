import { beforeAll, expect, test } from 'bun:test';

process.env.DATABASE_PATH = ':memory:';

const { app } = await import('../app');
const { initializeDatabase } = await import('../db/migrate');
const { createSession } = await import('../services/auth');

/** Everything else needs a login. A new route is on neither list until someone decides. */
const PUBLIC = ['GET /health', 'POST /hook/:slug', 'GET /hook/:slug', 'POST /api/auth/login', 'POST /api/auth/logout'];

const routes = app.routes.map(({ method, path }) => `${method} ${path.replace(/(.)\/$/, '$1')}`).filter((route) => !route.startsWith('OPTIONS '));
const closed = routes.filter((route) => !PUBLIC.includes(route));

function call(route: string, cookie: string): Promise<Response> {
    const [method = '', path = ''] = route.split(' ');
    const body = { name: 'x', slug: 'x', discordWebhookUrl: 'http://127.0.0.1/', embedConfig: '{}', currentPassword: 'x', newPassword: 'xxxxxx' };
    return app.handle(new Request(`http://localhost${path.replace(/:\w+/g, 'any')}`, {
        method,
        headers: { 'content-type': 'application/json', cookie },
        body: method === 'GET' ? undefined : JSON.stringify(body),
    }));
}

beforeAll(initializeDatabase);

test('the app has the public routes and others', () => {
    for (const route of PUBLIC) expect(routes).toContain(route);
    expect(closed.length).toBeGreaterThanOrEqual(17);
});

test.each(closed)('%s needs a login', async (route) => {
    for (const cookie of ['', 'session=made-up']) {
        const response = await call(route, cookie);
        expect(response.status).toBe(401);
        expect(await response.json()).toEqual({ success: false, error: 'Not authenticated' });
    }
});

test.each(closed)('%s answers after a login', async (route) => {
    const response = await call(route, `session=${createSession()}`);
    expect(response.status).not.toBe(401);
    expect(response.status).toBeLessThan(500);
});

test('a webhook needs no login', async () => {
    expect((await call('POST /hook/:slug', '')).status).toBe(404);
    expect((await call('GET /health', '')).status).toBe(200);
});

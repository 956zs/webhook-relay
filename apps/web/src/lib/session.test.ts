import { afterAll, expect, test } from 'bun:test';
import { loggedIn } from './session';

const api = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    fetch: (request) => new Response(null, {
        status: new URL(request.url).pathname === '/api/auth/me' && request.headers.get('cookie') === 'session=known' ? 200 : 401,
    }),
});
afterAll(() => api.stop(true));

const url = `http://127.0.0.1:${api.port}`;
const request = (cookie?: string) => new Request('http://localhost/api/ai/models', { method: 'POST', headers: cookie ? { cookie } : {} });

test('a known session is let in', async () => {
    expect(await loggedIn(request('session=known'), url)).toBe(true);
});

test('no session and an unknown one are not', async () => {
    expect(await loggedIn(request(), url)).toBe(false);
    expect(await loggedIn(request('session=made-up'), url)).toBe(false);
});

test('nobody is let in while the API is away', async () => {
    expect(await loggedIn(request('session=known'), 'http://127.0.0.1:1')).toBe(false);
});

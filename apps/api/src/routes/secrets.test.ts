import { afterAll, beforeAll, expect, test } from 'bun:test';

process.env.DATABASE_PATH = ':memory:';

const { app } = await import('../app');
const { initializeDatabase } = await import('../db/migrate');
const { createSession } = await import('../services/auth');

const SECRET = 'made-up-secret';
const discord = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: () => new Response(null, { status: 204 }) });
const discordWebhookUrl = `http://127.0.0.1:${discord.port}/webhooks/made-up-token`;
const cookie = `session=${createSession()}`;

async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = { cookie }): Promise<string> {
    const response = await app.handle(new Request(`http://localhost${path}`, {
        method,
        headers: { 'content-type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
    }));
    return response.text();
}

const find = (list: string, id: string) => JSON.parse(list).data.find((entry: { id: string }) => entry.id === id);

let endpointId = '';
let logId = '';

beforeAll(async () => {
    await initializeDatabase();
    endpointId = JSON.parse(await call('POST', '/api/endpoints', { name: 'With secret', slug: 'with-secret', discordWebhookUrl, secretToken: SECRET })).data.id;
    logId = JSON.parse(await call('POST', '/hook/with-secret', { a: 1 }, { 'X-Webhook-Secret': SECRET, 'x-webhook-event': 'push', cookie })).logId;
});

afterAll(() => discord.stop(true));

test('one endpoint comes with its address and secret, the list does not', async () => {
    const one = JSON.parse(await call('GET', `/api/endpoints/${endpointId}`)).data;
    expect(one).toMatchObject({ discordWebhookUrl, secretToken: SECRET });
    const list = await call('GET', '/api/endpoints');
    expect(find(list, endpointId)).toMatchObject({ name: 'With secret', slug: 'with-secret', isActive: true });
    expect(list).not.toContain(SECRET);
    expect(list).not.toContain('made-up-token');
});

test('logs keep the event but not the secret or a session', async () => {
    const list = await call('GET', '/api/logs');
    const one = await call('GET', `/api/logs/${logId}`);
    expect(JSON.parse(find(list, logId).requestHeaders)['x-webhook-event']).toBe('push');
    expect(JSON.parse(JSON.parse(one).data.requestHeaders)['x-webhook-event']).toBe('push');
    for (const answer of [list, one]) {
        expect(answer).not.toContain(SECRET);
        expect(answer).not.toContain(cookie);
        expect(answer).not.toContain('made-up-token');
    }
});

test.each(['not an address/made-up-token', 'htp://discord.example/made-up-token', 'http://127.0.0.1:9/made-up-token'])('the caller of a webhook does not learn where it goes: %s', async (address) => {
    const slug = `broken-${Bun.hash(address)}`;
    await call('POST', '/api/endpoints', { name: 'Broken', slug, discordWebhookUrl: address });
    const answer = await call('POST', `/hook/${slug}`, { a: 1 }, {});
    expect(JSON.parse(answer).success).toBe(false);
    expect(answer).not.toContain('made-up-token');
});

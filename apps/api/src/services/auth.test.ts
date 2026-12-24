import { beforeAll, beforeEach, expect, test } from 'bun:test';

process.env.DATABASE_PATH = ':memory:';
process.env.ADMIN_PASSWORD = 'right-one';

const { app } = await import('../app');
const { initializeDatabase } = await import('../db/migrate');
const { clearLoginAttempts, createSession, initializeAuth, takeLoginAttempt, validateSession } = await import('./auth');

const MINUTE = 60_000;

/** The status of a login. `forwarded` is what the proxies wrote down about the caller. */
async function login(password: string, forwarded = '10.0.0.1'): Promise<number> {
    const response = await app.handle(new Request('http://localhost/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': forwarded },
        body: JSON.stringify({ password }),
    }));
    return response.status;
}

function changePassword(token: string, currentPassword: string, newPassword: string): Promise<Response> {
    return app.handle(new Request('http://localhost/api/auth/change-password', {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: `session=${token}` },
        body: JSON.stringify({ currentPassword, newPassword }),
    }));
}

beforeAll(async () => {
    await initializeDatabase();
    await initializeAuth();
});

beforeEach(() => {
    // Far enough ahead that every attempt of the test before is forgotten.
    takeLoginAttempt('nobody', Date.now() + 1000 * MINUTE);
    clearLoginAttempts('nobody');
});

test('the right password logs in, a wrong one does not', async () => {
    expect(await login('right-one')).toBe(200);
    expect(await login('wrong')).toBe(401);
    expect(await login('')).toBe(401);
});

test('five wrong passwords lock an address, not the others', async () => {
    for (let n = 0; n < 5; n++) expect(await login('wrong')).toBe(401);
    expect(await login('right-one')).toBe(401);
    expect(await login('right-one', '10.0.0.2')).toBe(200);
});

test('passwords sent at the same moment are counted too', async () => {
    await Promise.all(Array.from({ length: 20 }, () => login('wrong')));
    expect(await login('right-one')).toBe(401);
});

test('the address is the one the nearest proxy saw, not a claimed one', async () => {
    for (let n = 0; n < 5; n++) await login('wrong', `1.2.3.${n}, 10.0.0.1`);
    expect(await login('right-one', '9.9.9.9, 10.0.0.1')).toBe(401);
});

test('made-up addresses run into the limit for all together', async () => {
    for (let n = 0; n < 30; n++) await login('wrong', `1.2.3.${n}`);
    expect(await login('right-one', '4.4.4.4')).toBe(401);
});

test('a login forgets the wrong passwords before it', async () => {
    for (let round = 0; round < 8; round++) {
        for (let n = 0; n < 4; n++) await login('wrong');
        expect(await login('right-one')).toBe(200);
    }
});

test('a new password ends every other session, a failed change ends none', async () => {
    const [mine, other] = [createSession(), createSession()];
    expect((await changePassword(mine, 'wrong', 'another-one')).status).toBe(400);
    expect([mine, other].map(validateSession)).toEqual([true, true]);
    expect((await changePassword(mine, 'right-one', 'another-one')).status).toBe(200);
    expect([mine, other].map(validateSession)).toEqual([true, false]);
    expect((await changePassword(mine, 'another-one', 'right-one')).status).toBe(200);
});

test('the lock ends 15 minutes after the last attempt that counted', () => {
    for (let n = 0; n < 5; n++) expect(takeLoginAttempt('a', n * MINUTE)).toBe(true);
    expect(takeLoginAttempt('a', 18 * MINUTE)).toBe(false);
    expect(takeLoginAttempt('a', 19 * MINUTE)).toBe(true);
});

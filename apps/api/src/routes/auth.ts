import { Elysia, t } from 'elysia';
import { verifyAdmin, createSession, validateSession, destroySession, destroyOtherSessions, changePassword, takeLoginAttempt, clearLoginAttempts } from '../services/auth';

// Helper to get client IP. Each proxy adds the address it saw at the end; what stands before it is only claimed.
function getClientIP(headers: Record<string, string | undefined>): string {
    return headers['x-forwarded-for']?.split(',').at(-1)?.trim()
        || headers['x-real-ip']
        || 'unknown';
}

export const authRoutes = new Elysia({ prefix: '/api/auth' })
    .post(
        '/login',
        async ({ body, cookie: { session }, set, headers }) => {
            const clientIP = getClientIP(headers);

            // Silently drop request if locked out (no detailed error to prevent enumeration)
            if (!takeLoginAttempt(clientIP)) {
                set.status = 401;
                return { success: false, error: 'Invalid password' };
            }

            const isValid = await verifyAdmin(body.password);

            if (!isValid) {
                set.status = 401;
                return { success: false, error: 'Invalid password' };
            }

            // Clear failed attempts on successful login
            clearLoginAttempts(clientIP);

            const token = createSession();
            session?.set({
                value: token,
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: 24 * 60 * 60, // 24 hours
                path: '/',
            });

            return { success: true };
        },
        {
            body: t.Object({
                password: t.String(),
            }),
        }
    )

    .post('/logout', async ({ cookie: { session } }) => {
        const token = session?.value as string | undefined;
        if (token && typeof token === 'string') {
            destroySession(token);
            session?.remove();
        }
        return { success: true };
    })
    .get('/me', async ({ cookie: { session }, set }) => {
        const token = session?.value as string | undefined;

        if (!token || typeof token !== 'string' || !validateSession(token)) {
            set.status = 401;
            return { success: false, error: 'Not authenticated' };
        }

        return { success: true, data: { authenticated: true } };
    })
    .post(
        '/change-password',
        async ({ body, cookie: { session }, set }) => {
            const token = session?.value as string | undefined;

            if (!token || typeof token !== 'string' || !validateSession(token)) {
                set.status = 401;
                return { success: false, error: 'Not authenticated' };
            }

            const success = await changePassword(body.currentPassword, body.newPassword);

            if (!success) {
                set.status = 400;
                return { success: false, error: 'Current password is incorrect' };
            }

            // Whoever got in with the old password is out
            destroyOtherSessions(token);

            return { success: true };
        },
        {
            body: t.Object({
                currentPassword: t.String(),
                newPassword: t.String({ minLength: 6 }),
            }),
        }
    );

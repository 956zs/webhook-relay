import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';

import { authRoutes } from './routes/auth';
import { endpointRoutes } from './routes/endpoints';
import { templateRoutes } from './routes/templates';
import { logRoutes } from './routes/logs';
import { hookRoutes } from './routes/hook';

/** Errors about the request itself. Anything else, such as the codes of the database, is ours. */
const CALLER_ERRORS = ['NOT_FOUND', 'PARSE', 'VALIDATION', 'INVALID_COOKIE_SIGNATURE', 'INVALID_FILE_TYPE'];

export const app = new Elysia()
    .use(
        cors({
            origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
            credentials: true,
        })
    )
    // Whatever breaks inside goes to our log. Its message can name tables, queries and values.
    .onError(({ code, error, set }) => {
        if (typeof code === 'number' || CALLER_ERRORS.includes(code)) return;
        console.error(error);
        set.status = 500;
        return { success: false, error: 'Internal error' };
    })
    // Body size limit: 1MB (prevents memory exhaustion attacks)
    .onParse(({ request }) => {
        const contentLength = request.headers.get('content-length');
        if (contentLength && parseInt(contentLength) > 1024 * 1024) {
            throw new Error('Payload too large');
        }
    })
    // Health check
    .get('/health', () => ({ status: 'ok', timestamp: new Date().toISOString() }))
    // API routes
    .use(authRoutes)
    .use(endpointRoutes)
    .use(templateRoutes)
    .use(logRoutes)
    // Webhook receiver (public, no auth)
    .use(hookRoutes);

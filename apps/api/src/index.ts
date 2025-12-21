import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';

import { authRoutes } from './routes/auth';
import { endpointRoutes } from './routes/endpoints';
import { templateRoutes } from './routes/templates';
import { logRoutes } from './routes/logs';
import { hookRoutes } from './routes/hook';
import { initializeAuth } from './services/auth';
import { initializeDatabase } from './db/migrate';

const PORT = process.env.PORT || 3001;

// Initialize database and auth
await initializeDatabase();
await initializeAuth();

const app = new Elysia()
    .use(
        cors({
            origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
            credentials: true,
        })
    )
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
    .use(hookRoutes)
    .listen(PORT);

console.log(`🚀 Webhook Relay API running at http://localhost:${PORT}`);
console.log(`📡 Webhook endpoint: http://localhost:${PORT}/hook/{slug}`);

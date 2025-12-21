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

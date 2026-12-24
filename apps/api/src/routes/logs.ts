import { Elysia, t } from 'elysia';
import { db, schema } from '../db';
import { eq, desc, and, like, sql } from 'drizzle-orm';
import { requireAuth } from './require-auth';
import { processWebhook } from '../services/webhook';
import type { LogRow } from '../db/schema';

const { logs, endpoints } = schema;

/** Headers that let someone in: the endpoint's secret, and the session of a browser that called the webhook. */
const PRIVATE_HEADERS = ['x-webhook-secret', 'authorization', 'cookie'];

/** A log as it may leave the server */
function shown(log: LogRow): LogRow {
    if (!log.requestHeaders) return log;
    const headers = Object.entries(JSON.parse(log.requestHeaders)).filter(([name]) => !PRIVATE_HEADERS.includes(name.toLowerCase()));
    return { ...log, requestHeaders: JSON.stringify(Object.fromEntries(headers)) };
}

export const logRoutes = new Elysia({ prefix: '/api/logs' })
    .use(requireAuth)
    .get(
        '/',
        async ({ query }) => {
            const page = Number(query.page) || 1;
            const limit = Math.min(Number(query.limit) || 20, 100);
            const offset = (page - 1) * limit;

            // Build filters
            const filters = [];
            if (query.endpointId) {
                filters.push(eq(logs.endpointId, query.endpointId));
            }
            if (query.status) {
                filters.push(eq(logs.status, query.status as 'success' | 'failed' | 'pending' | 'captured'));
            }

            const whereClause = filters.length > 0 ? and(...filters) : undefined;

            const [result, countResult] = await Promise.all([
                db.query.logs.findMany({
                    where: whereClause,
                    orderBy: [desc(logs.createdAt)],
                    limit,
                    offset,
                }),
                db
                    .select({ count: sql<number>`count(*)` })
                    .from(logs)
                    .where(whereClause),
            ]);

            const total = Number(countResult[0]?.count || 0);

            return {
                success: true,
                data: result.map(shown),
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit),
                },
            };
        },
        {
            query: t.Object({
                page: t.Optional(t.String()),
                limit: t.Optional(t.String()),
                endpointId: t.Optional(t.String()),
                status: t.Optional(t.String()),
            }),
        }
    )
    .get('/:id', async ({ params, set }) => {
        const result = await db.query.logs.findFirst({
            where: eq(logs.id, params.id),
        });

        if (!result) {
            set.status = 404;
            return { success: false, error: 'Log not found' };
        }

        return { success: true, data: shown(result) };
    })
    .delete('/:id', async ({ params, set }) => {
        const existing = await db.query.logs.findFirst({
            where: eq(logs.id, params.id),
        });

        if (!existing) {
            set.status = 404;
            return { success: false, error: 'Log not found' };
        }

        await db.delete(logs).where(eq(logs.id, params.id));
        return { success: true };
    })
    .post('/:id/retry', async ({ params, set }) => {
        const log = await db.query.logs.findFirst({
            where: eq(logs.id, params.id),
        });

        if (!log) {
            set.status = 404;
            return { success: false, error: 'Log not found' };
        }

        const endpoint = await db.query.endpoints.findFirst({
            where: eq(endpoints.id, log.endpointId),
        });

        if (!endpoint) {
            set.status = 404;
            return { success: false, error: 'Endpoint not found' };
        }

        // Send the original request again: same body, same event headers.
        // It already passed the secret check when it came in, so it gets the current secret.
        const payload = JSON.parse(log.requestBody);
        const headers = log.requestHeaders ? JSON.parse(log.requestHeaders) : undefined;
        const result = await processWebhook(endpoint.slug, payload, endpoint.secretToken ?? undefined, headers);

        return { success: result.success, logId: result.logId, error: result.error };
    })
    .delete('/', async ({ query }) => {
        // Clear all logs, optionally filtered by endpoint or status
        const filters = [];
        if (query.endpointId) {
            filters.push(eq(logs.endpointId, query.endpointId));
        }
        if (query.status) {
            filters.push(eq(logs.status, query.status as 'success' | 'failed' | 'pending' | 'captured'));
        }

        if (filters.length > 0) {
            await db.delete(logs).where(and(...filters));
        } else {
            await db.delete(logs);
        }

        return { success: true };
    });

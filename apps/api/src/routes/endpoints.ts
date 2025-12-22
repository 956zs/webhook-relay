import { Elysia, t } from 'elysia';
import { db, schema } from '../db';
import { eq, desc } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { validateSession } from '../services/auth';

const { endpoints, templates } = schema;

// Middleware to check authentication
const requireAuth = new Elysia()
    .derive(({ cookie: { session }, set }) => {
        const token = session?.value as string | undefined;
        if (!token || !validateSession(token)) {
            set.status = 401;
            return { isAuthenticated: false };
        }
        return { isAuthenticated: true };
    })
    .onBeforeHandle(({ isAuthenticated, set }) => {
        if (!isAuthenticated) {
            set.status = 401;
            return { success: false, error: 'Not authenticated' };
        }
    });

export const endpointRoutes = new Elysia({ prefix: '/api/endpoints' })
    .use(requireAuth)
    .get('/', async () => {
        const result = await db.query.endpoints.findMany({
            orderBy: [desc(endpoints.createdAt)],
        });
        return { success: true, data: result };
    })
    .get('/:id', async ({ params, set }) => {
        const result = await db.query.endpoints.findFirst({
            where: eq(endpoints.id, params.id),
        });

        if (!result) {
            set.status = 404;
            return { success: false, error: 'Endpoint not found' };
        }

        return { success: true, data: result };
    })
    .post(
        '/',
        async ({ body }) => {
            const id = nanoid();
            const slug = body.slug || generateSlug(body.name);

            await db.insert(endpoints).values({
                id,
                name: body.name,
                slug,
                discordWebhookUrl: body.discordWebhookUrl,
                templateId: body.templateId || null,
                secretToken: body.secretToken || null,
                isActive: body.isActive ?? true,
                captureMode: body.captureMode ?? false,
                eventTemplates: body.eventTemplates || null,
                ignoredEvents: body.ignoredEvents || null,
            });

            const created = await db.query.endpoints.findFirst({
                where: eq(endpoints.id, id),
            });

            return { success: true, data: created };
        },
        {
            body: t.Object({
                name: t.String(),
                slug: t.Optional(t.String()),
                discordWebhookUrl: t.String(),
                templateId: t.Optional(t.String()),
                secretToken: t.Optional(t.String()),
                isActive: t.Optional(t.Boolean()),
                captureMode: t.Optional(t.Boolean()),
                eventTemplates: t.Optional(t.Union([t.String(), t.Null()])),
                ignoredEvents: t.Optional(t.Union([t.String(), t.Null()])),
            }),
        }
    )
    .put(
        '/:id',
        async ({ params, body, set }) => {
            const existing = await db.query.endpoints.findFirst({
                where: eq(endpoints.id, params.id),
            });

            if (!existing) {
                set.status = 404;
                return { success: false, error: 'Endpoint not found' };
            }

            await db
                .update(endpoints)
                .set({
                    ...body,
                    updatedAt: new Date(),
                })
                .where(eq(endpoints.id, params.id));

            const updated = await db.query.endpoints.findFirst({
                where: eq(endpoints.id, params.id),
            });

            return { success: true, data: updated };
        },
        {
            body: t.Object({
                name: t.Optional(t.String()),
                slug: t.Optional(t.String()),
                discordWebhookUrl: t.Optional(t.String()),
                templateId: t.Optional(t.Union([t.String(), t.Null()])),
                secretToken: t.Optional(t.Union([t.String(), t.Null()])),
                isActive: t.Optional(t.Boolean()),
                captureMode: t.Optional(t.Boolean()),
                capturedPayload: t.Optional(t.Union([t.String(), t.Null()])),
                eventTemplates: t.Optional(t.Union([t.String(), t.Null()])),
                ignoredEvents: t.Optional(t.Union([t.String(), t.Null()])),
            }),
        }
    )
    .delete('/:id', async ({ params, set }) => {
        const existing = await db.query.endpoints.findFirst({
            where: eq(endpoints.id, params.id),
        });

        if (!existing) {
            set.status = 404;
            return { success: false, error: 'Endpoint not found' };
        }

        await db.delete(endpoints).where(eq(endpoints.id, params.id));
        return { success: true };
    });

function generateSlug(name: string): string {
    return name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 50) + '-' + nanoid(6);
}

import { Elysia, t } from 'elysia';
import { db, schema } from '../db';
import { eq, desc } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { validateSession } from '../services/auth';

const { templates } = schema;

// Middleware to check authentication
const requireAuth = new Elysia()
    .derive(({ cookie: { session }, set }) => {
        const token = session.value;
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

export const templateRoutes = new Elysia({ prefix: '/api/templates' })
    .use(requireAuth)
    .get('/', async () => {
        const result = await db.query.templates.findMany({
            orderBy: [desc(templates.createdAt)],
        });
        return { success: true, data: result };
    })
    .get('/:id', async ({ params, set }) => {
        const result = await db.query.templates.findFirst({
            where: eq(templates.id, params.id),
        });

        if (!result) {
            set.status = 404;
            return { success: false, error: 'Template not found' };
        }

        return { success: true, data: result };
    })
    .post(
        '/',
        async ({ body }) => {
            const id = nanoid();

            await db.insert(templates).values({
                id,
                name: body.name,
                description: body.description || '',
                embedConfig: body.embedConfig,
                isBuiltin: false,
            });

            const created = await db.query.templates.findFirst({
                where: eq(templates.id, id),
            });

            return { success: true, data: created };
        },
        {
            body: t.Object({
                name: t.String(),
                description: t.Optional(t.String()),
                embedConfig: t.String(), // JSON string
            }),
        }
    )
    .put(
        '/:id',
        async ({ params, body, set }) => {
            const existing = await db.query.templates.findFirst({
                where: eq(templates.id, params.id),
            });

            if (!existing) {
                set.status = 404;
                return { success: false, error: 'Template not found' };
            }

            // Don't allow editing built-in templates
            if (existing.isBuiltin) {
                set.status = 403;
                return { success: false, error: 'Cannot edit built-in templates' };
            }

            await db
                .update(templates)
                .set(body)
                .where(eq(templates.id, params.id));

            const updated = await db.query.templates.findFirst({
                where: eq(templates.id, params.id),
            });

            return { success: true, data: updated };
        },
        {
            body: t.Object({
                name: t.Optional(t.String()),
                description: t.Optional(t.String()),
                embedConfig: t.Optional(t.String()),
            }),
        }
    )
    .delete('/:id', async ({ params, set }) => {
        const existing = await db.query.templates.findFirst({
            where: eq(templates.id, params.id),
        });

        if (!existing) {
            set.status = 404;
            return { success: false, error: 'Template not found' };
        }

        if (existing.isBuiltin) {
            set.status = 403;
            return { success: false, error: 'Cannot delete built-in templates' };
        }

        await db.delete(templates).where(eq(templates.id, params.id));
        return { success: true };
    });

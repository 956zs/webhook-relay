import { Elysia } from 'elysia';
import { processWebhook } from '../services/webhook';

export const hookRoutes = new Elysia({ prefix: '/hook' })
    .post('/:slug', async ({ params, body, headers, set }) => {
        const secretToken = headers['x-webhook-secret'] || headers['authorization'];

        // Convert headers to plain object for processWebhook
        const headersObj: Record<string, string> = {};
        for (const [key, value] of Object.entries(headers)) {
            if (typeof value === 'string') {
                headersObj[key] = value;
            }
        }

        const result = await processWebhook(
            params.slug,
            body,
            secretToken?.replace('Bearer ', ''),
            headersObj
        );

        if (!result.success) {
            set.status = result.error === 'Endpoint not found' ? 404 : 400;
        }

        return result;
    })
    // Also support GET for testing/debugging
    .get('/:slug', async ({ params, set }) => {
        set.status = 200;
        return {
            message: `Webhook endpoint "${params.slug}" is active. Send POST requests to this URL.`,
            method: 'POST',
            contentType: 'application/json',
        };
    });

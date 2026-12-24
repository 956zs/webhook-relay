import { db, schema } from '../db';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { timingSafeEqual } from 'crypto';
import type { EmbedConfig, DiscordWebhookPayload } from 'shared/types';

const { endpoints, templates, logs } = schema;

/**
 * Process an incoming webhook request
 */
export async function processWebhook(
    slug: string,
    payload: unknown,
    secretToken?: string,
    headers?: Record<string, string>
): Promise<{ success: boolean; error?: string; logId?: string }> {
    // Find the endpoint
    const endpoint = await db.query.endpoints.findFirst({
        where: eq(endpoints.slug, slug),
    });

    if (!endpoint) {
        return { success: false, error: 'Endpoint not found' };
    }

    if (!endpoint.isActive) {
        return { success: false, error: 'Endpoint is disabled' };
    }

    // Verify secret token if configured (using timing-safe comparison)
    if (endpoint.secretToken) {
        const expectedToken = Buffer.from(endpoint.secretToken);
        const providedToken = Buffer.from(secretToken || '');

        // Timing-safe comparison (prevents timing attacks)
        const tokensMatch = expectedToken.length === providedToken.length &&
            timingSafeEqual(expectedToken, providedToken);

        if (!tokensMatch) {
            return { success: false, error: 'Invalid secret token' };
        }
    }

    if (payload === undefined) {
        return { success: false, error: 'Missing body' };
    }

    // Get event type from headers (e.g., X-Webhook-Event from Mix Space)
    const eventType = headers?.['x-webhook-event'] || headers?.['X-Webhook-Event'];

    // Check if this event should be ignored
    if (eventType && endpoint.ignoredEvents) {
        try {
            const ignoredEvents: string[] = JSON.parse(endpoint.ignoredEvents);
            if (ignoredEvents.includes(eventType)) {
                return { success: true, logId: undefined }; // Silently ignore
            }
        } catch {
            // Invalid JSON, ignore the filter
        }
    }

    const logId = nanoid();
    const requestBody = JSON.stringify(payload);
    const requestHeaders = headers ? JSON.stringify(headers) : null;

    // If in capture mode, save the payload and don't forward
    if (endpoint.captureMode) {
        await db.insert(logs).values({
            id: logId,
            endpointId: endpoint.id,
            requestBody,
            requestHeaders,
            status: 'captured',
        });

        // Save captured payload to endpoint
        await db
            .update(endpoints)
            .set({
                capturedPayload: requestBody,
                updatedAt: new Date(),
            })
            .where(eq(endpoints.id, endpoint.id));

        return { success: true, logId };
    }

    // Determine which template to use based on event type
    let templateId = endpoint.templateId;

    console.log('[Webhook Debug] Event type from header:', eventType);
    console.log('[Webhook Debug] Default templateId:', templateId);
    console.log('[Webhook Debug] eventTemplates raw:', endpoint.eventTemplates);

    if (eventType && endpoint.eventTemplates) {
        try {
            const eventTemplates: Record<string, string> = JSON.parse(endpoint.eventTemplates);
            console.log('[Webhook Debug] Parsed eventTemplates:', eventTemplates);
            if (eventTemplates[eventType]) {
                templateId = eventTemplates[eventType];
                console.log('[Webhook Debug] Using event-specific template:', templateId);
            } else {
                console.log('[Webhook Debug] No mapping for this event type, using default');
            }
        } catch (e) {
            console.log('[Webhook Debug] Failed to parse eventTemplates:', e);
            // Invalid JSON, use default template
        }
    }

    // Smart capture: if we have event routing configured but no template for this event, capture it
    const hasEventRouting = endpoint.eventTemplates && Object.keys(JSON.parse(endpoint.eventTemplates || '{}')).length > 0;

    if (!templateId && hasEventRouting && eventType) {
        console.log('[Webhook Debug] Unknown event type with event routing - capturing for later');
        await db.insert(logs).values({
            id: logId,
            endpointId: endpoint.id,
            requestBody,
            requestHeaders,
            status: 'captured',
        });
        return { success: true, logId };
    }

    // If no template configured, use raw passthrough
    if (!templateId) {
        console.log('[Webhook Debug] No template, using raw passthrough');
        return await sendToDiscord(endpoint.discordWebhookUrl, payload, logId, endpoint.id, requestBody, requestHeaders);
    }

    // Load template and transform
    const template = await db.query.templates.findFirst({
        where: eq(templates.id, templateId),
    });

    if (!template) {
        console.log('[Webhook Debug] Template not found, using raw passthrough');
        return await sendToDiscord(endpoint.discordWebhookUrl, payload, logId, endpoint.id, requestBody, requestHeaders);
    }

    try {
        const embedConfig: EmbedConfig = JSON.parse(template.embedConfig);
        const discordPayload = transformPayload(payload as Record<string, unknown>, embedConfig);
        return await sendToDiscord(endpoint.discordWebhookUrl, discordPayload, logId, endpoint.id, requestBody, requestHeaders);
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Transform failed';
        await db.insert(logs).values({
            id: logId,
            endpointId: endpoint.id,
            requestBody,
            requestHeaders,
            status: 'failed',
            errorMessage,
        });
        return { success: false, error: errorMessage, logId };
    }
}

/**
 * Send payload to Discord webhook
 */
async function sendToDiscord(
    webhookUrl: string,
    payload: unknown,
    logId: string,
    endpointId: string,
    requestBody: string,
    requestHeaders: string | null
): Promise<{ success: boolean; error?: string; logId: string }> {
    try {
        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        const transformedPayload = JSON.stringify(payload);

        if (response.ok) {
            await db.insert(logs).values({
                id: logId,
                endpointId,
                requestBody,
                requestHeaders,
                transformedPayload,
                status: 'success',
                responseStatus: response.status,
            });
            return { success: true, logId };
        } else {
            const errorText = await response.text();
            await db.insert(logs).values({
                id: logId,
                endpointId,
                requestBody,
                requestHeaders,
                transformedPayload,
                status: 'failed',
                errorMessage: errorText,
                responseStatus: response.status,
            });
            return { success: false, error: errorText, logId };
        }
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Network error';
        await db.insert(logs).values({
            id: logId,
            endpointId,
            requestBody,
            requestHeaders,
            status: 'failed',
            errorMessage,
        });
        return { success: false, error: errorMessage, logId };
    }
}

/**
 * Transform incoming payload to Discord embed format using template config
 */
function transformPayload(
    payload: Record<string, unknown>,
    config: EmbedConfig
): DiscordWebhookPayload {
    const resolveVariable = (template: string | undefined): string | undefined => {
        if (!template) return undefined;

        // Replace {{path.to.value}} with actual values
        return template.replace(/\{\{([^}]+)\}\}/g, (_, path) => {
            const value = getNestedValue(payload, path.trim());
            return value !== undefined ? String(value) : '';
        });
    };

    const embed: Record<string, unknown> = {};

    if (config.title) embed.title = resolveVariable(config.title);
    if (config.description) embed.description = resolveVariable(config.description);
    if (config.url) embed.url = resolveVariable(config.url);
    if (config.color !== undefined) embed.color = config.color;
    if (config.timestamp) embed.timestamp = new Date().toISOString();

    if (config.footer) {
        embed.footer = {
            text: resolveVariable(config.footer.text),
            icon_url: resolveVariable(config.footer.iconUrl),
        };
    }

    if (config.thumbnail?.url) {
        embed.thumbnail = { url: resolveVariable(config.thumbnail.url) };
    }

    if (config.image?.url) {
        embed.image = { url: resolveVariable(config.image.url) };
    }

    if (config.author?.name) {
        embed.author = {
            name: resolveVariable(config.author.name),
            url: resolveVariable(config.author.url),
            icon_url: resolveVariable(config.author.iconUrl),
        };
    }

    if (config.fields && config.fields.length > 0) {
        embed.fields = config.fields.map((field) => ({
            name: resolveVariable(field.name) || 'Field',
            value: resolveVariable(field.value) || '',
            inline: field.inline,
        }));
    }

    return { embeds: [embed] };
}

/**
 * Get nested value from object using dot notation path
 */
function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
    const keys = path.replace(/\[(\d+)\]/g, '.$1').split('.');
    let current: unknown = obj;

    for (const key of keys) {
        if (current === null || current === undefined) return undefined;
        if (typeof current !== 'object') return undefined;
        current = (current as Record<string, unknown>)[key];
    }

    return current;
}

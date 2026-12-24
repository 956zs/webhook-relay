// What one log entry looks like as the message it became.

import type { Endpoint, Log, Template } from '@/lib/api';
import { messageFrom, partsOf, plain, readConfig, webUrl, type EmbedConfig, type Message, type Part, type Payload } from '@/lib/embed';

/**
 * - sent: Discord has it
 * - failed: it did not arrive
 * - waiting: kept, because its endpoint has no template yet
 * - kept: kept, because its endpoint only collects
 */
export type Fate = 'sent' | 'failed' | 'waiting' | 'kept';

export interface Received {
    message: Message;
    fate: Fate;
    template?: Template;
    /** Why it did not arrive. */
    error?: string;
}

function readJson(text: string | null | undefined): unknown {
    try {
        return JSON.parse(text ?? '');
    } catch {
        return undefined;
    }
}

const isObject = (value: unknown): value is Payload => value !== null && typeof value === 'object' && !Array.isArray(value);

export function bodyOf(log: Log): Payload {
    const body = readJson(log.requestBody);
    return isObject(body) ? body : { body };
}

function header(log: Log, names: string[]): string | undefined {
    const headers = readJson(log.requestHeaders);
    if (!isObject(headers)) return undefined;
    for (const [key, value] of Object.entries(headers)) {
        if (typeof value === 'string' && value && names.includes(key.toLowerCase())) return value;
    }
    return undefined;
}

/** The event name the relay itself routes by. */
export const routedEvent = (log: Log) => header(log, ['x-webhook-event']);

/** The event name to show: also the ones GitHub and GitLab send. */
export const eventOf = (log: Log) => routedEvent(log) ?? header(log, ['x-github-event', 'x-gitlab-event']);

export function readEvents(endpoint: Pick<Endpoint, 'eventTemplates' | 'ignoredEvents'>): { templates: Record<string, string>; ignored: string[] } {
    const templates = readJson(endpoint.eventTemplates);
    const ignored = readJson(endpoint.ignoredEvents);
    return {
        templates: isObject(templates) ? Object.fromEntries(Object.entries(templates).filter((entry): entry is [string, string] => typeof entry[1] === 'string')) : {},
        ignored: Array.isArray(ignored) ? ignored.filter((event): event is string => typeof event === 'string') : [],
    };
}

/** The template the relay takes for this request, the same choice as in the API. */
export function templateFor(log: Log, endpoint: Endpoint | undefined, templates: Template[]): Template | undefined {
    if (!endpoint) return undefined;
    const event = routedEvent(log);
    const id = (event && readEvents(endpoint).templates[event]) || endpoint.templateId;
    return templates.find((template) => template.id === id);
}

/** First words of a payload that nobody has written a template for. */
export function firstText(payload: unknown, path = ''): Part[] {
    if (typeof payload === 'string') return payload.trim() ? [{ text: payload, path }] : [];
    if (payload === null || typeof payload !== 'object') return [];
    const entries = Object.entries(payload);
    const named = ['title', 'message', 'text', 'content', 'name', 'subject'].flatMap((key) => entries.filter(([own]) => own === key));
    for (const [key, value] of [...named, ...entries]) {
        const found = firstText(value, path ? `${path}.${key}` : key);
        if (found.length > 0) return found;
    }
    return [];
}

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

/** Stored text cut into parts again. When the template has changed since, the text stands as it was sent. */
export function matched(sent: string, template: string | undefined, payload: unknown): Part[] {
    if (!sent) return [];
    const parts = partsOf(template, payload);
    return plain(parts) === sent ? parts.filter((part) => part.text) : [{ text: sent }];
}

/** The embed that was sent, as a message. Without a template (passed on as it came) every word is from the payload. */
function messageFromEmbed(embed: Payload, config: EmbedConfig | undefined, payload: Payload): Message {
    const own = (sent: unknown, template: string | undefined, path: string): Part[] =>
        config ? matched(text(sent), template, payload) : text(sent) ? [{ text: text(sent), path }] : [];
    const part = (value: unknown): Payload => (isObject(value) ? value : {});
    const fields = Array.isArray(embed.fields) ? embed.fields.filter(isObject) : [];
    return {
        title: own(embed.title, config?.title, 'embeds.0.title'),
        text: own(embed.description, config?.description, 'embeds.0.description'),
        author: own(part(embed.author).name, config?.author?.name, 'embeds.0.author.name'),
        footer: own(part(embed.footer).text, config?.footer?.text, 'embeds.0.footer.text'),
        fields: fields.map((field, index) => ({
            name: own(field.name, config?.fields?.[index]?.name, `embeds.0.fields.${index}.name`),
            value: own(field.value, config?.fields?.[index]?.value, `embeds.0.fields.${index}.value`),
            inline: field.inline === true,
        })),
        color: typeof embed.color === 'number' ? embed.color : undefined,
        url: webUrl(embed.url),
        image: webUrl(part(embed.image).url),
        thumbnail: webUrl(part(embed.thumbnail).url),
        authorIcon: webUrl(part(embed.author).icon_url),
        footerIcon: webUrl(part(embed.footer).icon_url),
    };
}

const EMPTY: Message = { title: [], text: [], author: [], footer: [], fields: [] };

export function hasWords(message: Message): boolean {
    return [message.title, message.text, ...message.fields.map((field) => field.value)].some((parts) => plain(parts).trim());
}

export function received(log: Log, endpoint: Endpoint | undefined, templates: Template[]): Received {
    const payload = bodyOf(log);
    const template = templateFor(log, endpoint, templates);
    const config = template ? readConfig(template.embedConfig) : undefined;
    const sent = readJson(log.transformedPayload);
    const embed = isObject(sent) && Array.isArray(sent.embeds) && isObject(sent.embeds[0]) ? sent.embeds[0] : undefined;

    let message: Message = EMPTY;
    if (embed) {
        // Passed on without a template, the embed is the payload itself.
        const passedOn = log.transformedPayload === log.requestBody;
        message = messageFromEmbed(embed, passedOn ? undefined : config ?? {}, payload);
    } else if (isObject(sent) && text(sent.content)) {
        message = { ...EMPTY, title: [{ text: text(sent.content), path: 'content' }] };
    } else if (config) {
        message = messageFrom(config, payload);
    }
    if (!hasWords(message)) message = { ...message, title: firstText(payload) };
    if (!hasWords(message) && endpoint) message = { ...message, title: [{ text: endpoint.name }] };

    const fate: Fate = log.status === 'success' ? 'sent' : log.status === 'captured' ? (template ? 'kept' : 'waiting') : log.status === 'failed' ? 'failed' : 'kept';
    return { message, fate, template, error: log.errorMessage ?? undefined };
}

/** One line for a list. */
export function headline(message: Message): Part[] {
    const parts = [message.title, message.text, ...message.fields.map((field) => field.value)].find((candidate) => plain(candidate).trim());
    return (parts ?? []).filter((part) => part.text);
}

/** The payload to try a template with: the newest request that really used it, else the newest one. */
export function sampleFor(template: Template | undefined, logs: Log[], endpoints: Endpoint[], templates: Template[]): Log | undefined {
    if (!template) return logs[0];
    return logs.find((log) => templateFor(log, endpoints.find((endpoint) => endpoint.id === log.endpointId), templates)?.id === template.id) ?? logs[0];
}

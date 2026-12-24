// What a template makes of a payload, as text that remembers where each piece came from.

export interface EmbedField {
    name: string;
    value: string;
    inline?: boolean;
}

export interface EmbedConfig {
    title?: string;
    description?: string;
    color?: number;
    url?: string;
    timestamp?: boolean;
    footer?: { text?: string; iconUrl?: string };
    thumbnail?: { url?: string };
    image?: { url?: string };
    author?: { name?: string; url?: string; iconUrl?: string };
    fields?: EmbedField[];
}

export type Payload = Record<string, unknown>;

/** A piece of text. With a path it came from the payload, without one the template wrote it. */
export interface Part {
    text: string;
    path?: string;
    missing?: boolean;
}

export interface Message {
    title: Part[];
    text: Part[];
    author: Part[];
    footer: Part[];
    fields: Array<{ name: Part[]; value: Part[]; inline: boolean }>;
    color?: number;
    url?: string;
    image?: string;
    thumbnail?: string;
    authorIcon?: string;
    footerIcon?: string;
}

const VARIABLE = /\{\{([^}]+)\}\}/g;

/** The value at `a.b.0.c` or `a.b[0].c`. */
export function valueAt(payload: unknown, path: string): unknown {
    let current: unknown = payload;
    for (const key of path.replace(/\[(\d+)\]/g, '.$1').split('.')) {
        if (current === null || typeof current !== 'object') return undefined;
        current = (current as Payload)[key];
    }
    return current;
}

/** The length of the longest piece a line may not be broken in, at least 1. */
export function longestWord(line: string): number {
    return Math.max(1, ...Array.from(line.matchAll(/[!-~]+/g), (word) => word[0].length));
}

/** Cut a template line into its written text and its values. Values the payload lacks are marked. */
export function partsOf(template: string | undefined, payload: unknown): Part[] {
    const parts: Part[] = [];
    if (!template) return parts;
    let end = 0;
    for (const match of template.matchAll(VARIABLE)) {
        if (match.index > end) parts.push({ text: template.slice(end, match.index) });
        const path = match[1].trim();
        const value = valueAt(payload, path);
        parts.push(value === undefined ? { text: '', path, missing: true } : { text: String(value), path });
        end = match.index + match[0].length;
    }
    if (end < template.length) parts.push({ text: template.slice(end) });
    return parts;
}

export function plain(parts: Part[]): string {
    return parts.map((part) => part.text).join('');
}

/** Only addresses a browser may open or load: never `javascript:` and the like out of a payload. */
export function webUrl(value: unknown): string | undefined {
    if (typeof value !== 'string') return undefined;
    try {
        const url = new URL(value.trim());
        return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
    } catch {
        return undefined;
    }
}

const urlFrom = (template: string | undefined, payload: unknown) => webUrl(plain(partsOf(template, payload)));

export function messageFrom(config: EmbedConfig, payload: unknown): Message {
    return {
        title: partsOf(config.title, payload),
        text: partsOf(config.description, payload),
        author: partsOf(config.author?.name, payload),
        footer: partsOf(config.footer?.text, payload),
        fields: (config.fields ?? []).map((field) => ({
            name: partsOf(field.name, payload),
            value: partsOf(field.value, payload),
            inline: field.inline ?? false,
        })),
        color: config.color,
        url: urlFrom(config.url, payload),
        image: urlFrom(config.image?.url, payload),
        thumbnail: urlFrom(config.thumbnail?.url, payload),
        authorIcon: urlFrom(config.author?.iconUrl, payload),
        footerIcon: urlFrom(config.footer?.iconUrl, payload),
    };
}

/** Every path a template uses, written the way the payload tree writes them. */
export function usedPaths(config: EmbedConfig): Set<string> {
    const paths = new Set<string>();
    const read = (value: unknown): void => {
        if (typeof value === 'string') {
            for (const match of value.matchAll(VARIABLE)) paths.add(match[1].trim().replace(/\[(\d+)\]/g, '.$1'));
        } else if (value !== null && typeof value === 'object') {
            Object.values(value).forEach(read);
        }
    };
    read(config);
    return paths;
}

/** Put a variable into a line at the caret, over what is selected. */
export function insertVariable(line: string, start: number, end: number, path: string): { line: string; caret: number } {
    const variable = `{{${path}}}`;
    return { line: line.slice(0, start) + variable + line.slice(end), caret: start + variable.length };
}

/** A stored template, or an empty one when its text cannot be read. */
export function readConfig(json: string | undefined): EmbedConfig {
    try {
        const config: unknown = JSON.parse(json ?? '');
        return config !== null && typeof config === 'object' && !Array.isArray(config) ? (config as EmbedConfig) : {};
    } catch {
        return {};
    }
}

/** Leave out what is empty, so an unused line does not reach Discord as an empty one. */
export function tidyConfig(config: EmbedConfig): EmbedConfig {
    const tidy: EmbedConfig = {};
    if (config.title?.trim()) tidy.title = config.title;
    if (config.description?.trim()) tidy.description = config.description;
    if (config.color !== undefined) tidy.color = config.color;
    if (config.url?.trim()) tidy.url = config.url;
    if (config.timestamp) tidy.timestamp = true;
    if (config.footer?.text?.trim()) tidy.footer = { text: config.footer.text, ...(config.footer.iconUrl?.trim() ? { iconUrl: config.footer.iconUrl } : {}) };
    if (config.thumbnail?.url?.trim()) tidy.thumbnail = { url: config.thumbnail.url };
    if (config.image?.url?.trim()) tidy.image = { url: config.image.url };
    if (config.author?.name?.trim()) {
        tidy.author = { name: config.author.name };
        if (config.author.url?.trim()) tidy.author.url = config.author.url;
        if (config.author.iconUrl?.trim()) tidy.author.iconUrl = config.author.iconUrl;
    }
    const fields = (config.fields ?? []).filter((field) => field.name.trim() || field.value.trim());
    if (fields.length > 0) tidy.fields = fields;
    return tidy;
}

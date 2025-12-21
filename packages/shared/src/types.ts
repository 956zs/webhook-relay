// Shared types for webhook-relay

export interface DiscordEmbed {
    title?: string;
    description?: string;
    url?: string;
    color?: number;
    timestamp?: string;
    footer?: {
        text: string;
        icon_url?: string;
    };
    thumbnail?: {
        url: string;
    };
    image?: {
        url: string;
    };
    author?: {
        name: string;
        url?: string;
        icon_url?: string;
    };
    fields?: Array<{
        name: string;
        value: string;
        inline?: boolean;
    }>;
}

export interface DiscordWebhookPayload {
    content?: string;
    username?: string;
    avatar_url?: string;
    embeds?: DiscordEmbed[];
}

export interface Endpoint {
    id: string;
    name: string;
    slug: string;
    discordWebhookUrl: string;
    templateId: string | null;
    secretToken: string | null;
    isActive: boolean;
    captureMode: boolean;
    capturedPayload: string | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface Template {
    id: string;
    name: string;
    description: string;
    embedConfig: string; // JSON string
    isBuiltin: boolean;
    createdAt: Date;
}

export interface Log {
    id: string;
    endpointId: string;
    requestBody: string;
    transformedPayload: string | null;
    status: 'success' | 'failed' | 'pending' | 'captured';
    errorMessage: string | null;
    responseStatus: number | null;
    createdAt: Date;
}

export interface EmbedConfig {
    title?: string;
    description?: string;
    color?: number;
    url?: string;
    timestamp?: boolean;
    footer?: {
        text?: string;
        iconUrl?: string;
    };
    thumbnail?: {
        url?: string;
    };
    image?: {
        url?: string;
    };
    author?: {
        name?: string;
        url?: string;
        iconUrl?: string;
    };
    fields?: Array<{
        name: string;
        value: string;
        inline?: boolean;
    }>;
}

// API Response types
export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
}

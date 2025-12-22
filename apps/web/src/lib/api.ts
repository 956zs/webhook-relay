// Use relative path - API calls go through Next.js rewrite to backend
const API_BASE = '';

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

async function fetchApi<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<ApiResponse<T>> {
    const res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options.headers,
        },
        credentials: 'include',
    });

    const data = await res.json();
    return data;
}

// Auth
export async function login(password: string) {
    return fetchApi('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ password }),
    });
}

export async function logout() {
    return fetchApi('/api/auth/logout', { method: 'POST' });
}

export async function checkAuth() {
    return fetchApi<{ authenticated: boolean }>('/api/auth/me');
}

export async function changePassword(currentPassword: string, newPassword: string) {
    return fetchApi('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
    });
}

// Endpoints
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
    eventTemplates: string | null;  // JSON: {"POST_CREATE": "template-id", ...}
    ignoredEvents: string | null;   // JSON array: ["POST_DELETE", "health_check"]
    createdAt: string;
    updatedAt: string;
}

export async function getEndpoints() {
    return fetchApi<Endpoint[]>('/api/endpoints');
}

export async function getEndpoint(id: string) {
    return fetchApi<Endpoint>(`/api/endpoints/${id}`);
}

export async function createEndpoint(data: Partial<Endpoint>) {
    return fetchApi<Endpoint>('/api/endpoints', {
        method: 'POST',
        body: JSON.stringify(data),
    });
}

export async function updateEndpoint(id: string, data: Partial<Endpoint>) {
    return fetchApi<Endpoint>(`/api/endpoints/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
}

export async function deleteEndpoint(id: string) {
    return fetchApi(`/api/endpoints/${id}`, { method: 'DELETE' });
}

// Templates
export interface Template {
    id: string;
    name: string;
    description: string;
    eventType?: string;
    embedConfig: string;
    isBuiltin: boolean;
    createdAt: string;
}

export async function getTemplates() {
    return fetchApi<Template[]>('/api/templates');
}

export async function getTemplate(id: string) {
    return fetchApi<Template>(`/api/templates/${id}`);
}

export async function createTemplate(data: Partial<Template>) {
    return fetchApi<Template>('/api/templates', {
        method: 'POST',
        body: JSON.stringify(data),
    });
}

export async function updateTemplate(id: string, data: Partial<Template>) {
    return fetchApi<Template>(`/api/templates/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
}

export async function deleteTemplate(id: string) {
    return fetchApi(`/api/templates/${id}`, { method: 'DELETE' });
}

// Logs
export interface Log {
    id: string;
    endpointId: string;
    requestBody: string;
    requestHeaders: string | null;
    transformedPayload: string | null;
    status: 'success' | 'failed' | 'pending' | 'captured';
    errorMessage: string | null;
    responseStatus: number | null;
    createdAt: string;
}

export async function getLogs(params?: {
    page?: number;
    limit?: number;
    endpointId?: string;
    status?: string;
}) {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.endpointId) searchParams.set('endpointId', params.endpointId);
    if (params?.status) searchParams.set('status', params.status);

    return fetchApi<Log[]>(`/api/logs?${searchParams.toString()}`);
}

export async function retryLog(id: string) {
    return fetchApi(`/api/logs/${id}/retry`, { method: 'POST' });
}

export async function deleteLog(id: string) {
    return fetchApi(`/api/logs/${id}`, { method: 'DELETE' });
}

export async function clearLogs(params?: { endpointId?: string; status?: string }) {
    const searchParams = new URLSearchParams();
    if (params?.endpointId) searchParams.set('endpointId', params.endpointId);
    if (params?.status) searchParams.set('status', params.status);

    return fetchApi(`/api/logs?${searchParams.toString()}`, { method: 'DELETE' });
}

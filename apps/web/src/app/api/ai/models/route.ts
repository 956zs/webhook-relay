import { NextRequest, NextResponse } from 'next/server';
import { loggedIn } from '@/lib/session';

// Proxy AI model list requests to bypass CORS
export async function POST(request: NextRequest) {
    if (!(await loggedIn(request))) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

    try {
        const body = await request.json();
        const { provider, apiKey, baseUrl } = body;

        console.log('[AI Proxy] Fetching models for:', provider);
        console.log('[AI Proxy] Base URL:', baseUrl || '(default)');

        if (!apiKey) {
            return NextResponse.json({ error: 'API key is required' }, { status: 400 });
        }

        if (provider === 'openai') {
            return await fetchOpenAIModels(apiKey, baseUrl);
        } else if (provider === 'gemini') {
            return await fetchGeminiModels(apiKey, baseUrl);
        }

        return NextResponse.json({ error: 'Unknown provider' }, { status: 400 });
    } catch (error) {
        console.error('[AI Proxy] Error:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Model fetch failed' },
            { status: 500 }
        );
    }
}

async function fetchOpenAIModels(apiKey: string, customBaseUrl: string) {
    const baseUrl = (customBaseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
    const endpoint = `${baseUrl}/models`;

    console.log('[AI Proxy] OpenAI models endpoint:', endpoint);

    const response = await fetch(endpoint, {
        headers: {
            'Authorization': `Bearer ${apiKey}`,
        },
    });

    const data = await response.json();

    if (!response.ok) {
        console.error('[AI Proxy] OpenAI error:', data);
        return NextResponse.json(
            { error: data.error?.message || 'Failed to fetch models' },
            { status: response.status }
        );
    }

    // Filter to chat models
    const chatModels = (data.data || [])
        .filter((m: { id: string }) =>
            m.id.includes('gpt') ||
            m.id.includes('claude') ||
            m.id.includes('llama') ||
            m.id.includes('mistral') ||
            m.id.includes('deepseek')
        )
        .map((m: { id: string }) => ({
            id: m.id,
            name: m.id,
        }))
        .sort((a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id));

    return NextResponse.json({ models: chatModels });
}

async function fetchGeminiModels(apiKey: string, customBaseUrl: string) {
    let baseUrl = (customBaseUrl || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, '');

    // Auto-append /v1beta if base URL doesn't contain version path
    if (customBaseUrl && !baseUrl.includes('/v1beta') && !baseUrl.includes('/v1/')) {
        baseUrl = `${baseUrl}/v1beta`;
        console.log('[AI Proxy] Auto-appended /v1beta to base URL');
    }

    const endpoint = `${baseUrl}/models?key=${apiKey}`;

    console.log('[AI Proxy] Gemini models endpoint:', endpoint.replace(apiKey, '***'));

    const response = await fetch(endpoint);
    const data = await response.json();

    if (!response.ok) {
        console.error('[AI Proxy] Gemini error:', data);
        return NextResponse.json(
            { error: data.error?.message || 'Failed to fetch models' },
            { status: response.status }
        );
    }

    // Filter to generative models
    const models = (data.models || [])
        .filter((m: { supportedGenerationMethods?: string[] }) =>
            m.supportedGenerationMethods?.includes('generateContent')
        )
        .map((m: { name: string; displayName?: string }) => ({
            id: m.name.replace('models/', ''),
            name: m.displayName || m.name.replace('models/', ''),
        }));

    return NextResponse.json({ models });
}

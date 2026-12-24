import { NextRequest, NextResponse } from 'next/server';
import { loggedIn } from '@/lib/session';

// Proxy AI generation requests to bypass CORS
export async function POST(request: NextRequest) {
    if (!(await loggedIn(request))) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

    try {
        const body = await request.json();
        const { provider, apiKey, baseUrl, model, messages, prompt } = body;

        console.log('[AI Proxy] Provider:', provider);
        console.log('[AI Proxy] Base URL:', baseUrl || '(default)');
        console.log('[AI Proxy] Model:', model);

        if (!apiKey) {
            return NextResponse.json({ error: 'API key is required' }, { status: 400 });
        }

        if (provider === 'openai') {
            return await proxyOpenAI(apiKey, baseUrl, model, messages);
        } else if (provider === 'gemini') {
            return await proxyGemini(apiKey, baseUrl, model, prompt);
        }

        return NextResponse.json({ error: 'Unknown provider' }, { status: 400 });
    } catch (error) {
        console.error('[AI Proxy] Error:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Proxy request failed' },
            { status: 500 }
        );
    }
}

async function proxyOpenAI(
    apiKey: string,
    customBaseUrl: string,
    model: string,
    messages: Array<{ role: string; content: string }>
) {
    const baseUrl = (customBaseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
    const endpoint = `${baseUrl}/chat/completions`;

    console.log('[AI Proxy] OpenAI endpoint:', endpoint);

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: model || 'gpt-4o-mini',
            messages,
            temperature: 0.7,
        }),
    });

    console.log('[AI Proxy] Response status:', response.status, response.statusText);
    console.log('[AI Proxy] Response headers:', Object.fromEntries(response.headers.entries()));

    // Get response as text first
    const responseText = await response.text();
    console.log('[AI Proxy] Response text (first 1000 chars):', responseText.substring(0, 1000));

    // Try to parse as JSON
    let data;
    try {
        data = JSON.parse(responseText);
    } catch {
        console.error('[AI Proxy] Failed to parse JSON, raw response:', responseText);
        return NextResponse.json(
            { error: `Invalid JSON response: ${responseText.substring(0, 200)}` },
            { status: 500 }
        );
    }

    if (!response.ok) {
        console.error('[AI Proxy] OpenAI error:', data);
        return NextResponse.json(
            { error: data.error?.message || `OpenAI API error (${response.status})` },
            { status: response.status }
        );
    }

    return NextResponse.json(data);
}

async function proxyGemini(
    apiKey: string,
    customBaseUrl: string,
    model: string,
    prompt: string
) {
    let baseUrl = (customBaseUrl || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, '');

    // Auto-append /v1beta if base URL doesn't contain version path
    if (customBaseUrl && !baseUrl.includes('/v1beta') && !baseUrl.includes('/v1/')) {
        baseUrl = `${baseUrl}/v1beta`;
        console.log('[AI Proxy] Auto-appended /v1beta to base URL');
    }

    const endpoint = `${baseUrl}/models/${model || 'gemini-1.5-flash'}:generateContent?key=${apiKey}`;

    console.log('[AI Proxy] Gemini endpoint:', endpoint.replace(apiKey, '***'));

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            contents: [
                {
                    parts: [{ text: prompt }],
                },
            ],
            generationConfig: {
                temperature: 0.7,
            },
        }),
    });

    console.log('[AI Proxy] Response status:', response.status, response.statusText);
    console.log('[AI Proxy] Response headers:', Object.fromEntries(response.headers.entries()));

    // Get response as text first
    const responseText = await response.text();
    console.log('[AI Proxy] Response text (first 1000 chars):', responseText.substring(0, 1000));

    // Try to parse as JSON
    let data;
    try {
        data = JSON.parse(responseText);
    } catch {
        console.error('[AI Proxy] Failed to parse JSON, raw response:', responseText);
        return NextResponse.json(
            { error: `Invalid JSON response: ${responseText.substring(0, 200)}` },
            { status: 500 }
        );
    }

    if (!response.ok) {
        console.error('[AI Proxy] Gemini error:', data);
        return NextResponse.json(
            { error: data.error?.message || `Gemini API error (${response.status})` },
            { status: response.status }
        );
    }

    return NextResponse.json(data);
}

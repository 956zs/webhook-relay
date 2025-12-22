// Fetch available models from AI providers
// Now uses backend proxy to bypass CORS issues

export interface ModelInfo {
    id: string;
    name: string;
}

export async function fetchOpenAIModels(apiKey: string, baseUrl?: string): Promise<ModelInfo[]> {
    console.log('[AI Debug] Fetching OpenAI models via proxy...');

    try {
        const response = await fetch('/api/ai/models', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                provider: 'openai',
                apiKey,
                baseUrl,
            }),
        });

        console.log('[AI Debug] Proxy response status:', response.status);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error('[AI Debug] Model fetch failed:', errorData);
            return [];
        }

        const data = await response.json();
        console.log('[AI Debug] Models received:', data.models?.length || 0);
        return data.models || [];
    } catch (error) {
        console.error('[AI Debug] Model fetch error:', error);
        return [];
    }
}

export async function fetchGeminiModels(apiKey: string, baseUrl?: string): Promise<ModelInfo[]> {
    console.log('[AI Debug] Fetching Gemini models via proxy...');

    try {
        const response = await fetch('/api/ai/models', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                provider: 'gemini',
                apiKey,
                baseUrl,
            }),
        });

        console.log('[AI Debug] Proxy response status:', response.status);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error('[AI Debug] Model fetch failed:', errorData);
            return [];
        }

        const data = await response.json();
        console.log('[AI Debug] Models received:', data.models?.length || 0);
        return data.models || [];
    } catch (error) {
        console.error('[AI Debug] Model fetch error:', error);
        return [];
    }
}

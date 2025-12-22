// Fetch available models from AI providers

export interface ModelInfo {
    id: string;
    name: string;
}

export async function fetchOpenAIModels(apiKey: string, baseUrl?: string): Promise<ModelInfo[]> {
    const url = baseUrl || 'https://api.openai.com/v1';
    const endpoint = `${url}/models`;

    console.log('[AI Debug] Fetching OpenAI models from:', endpoint);

    try {
        const response = await fetch(endpoint, {
            headers: {
                'Authorization': `Bearer ${apiKey}`,
            },
        });

        console.log('[AI Debug] Model fetch status:', response.status, response.statusText);

        if (!response.ok) {
            const errorText = await response.text();
            console.error('[AI Debug] Model fetch failed:', errorText);
            throw new Error('Failed to fetch models');
        }

        const data = await response.json();
        console.log('[AI Debug] Raw models count:', data.data?.length || 0);

        // Filter to chat models and sort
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
            .sort((a: ModelInfo, b: ModelInfo) => a.id.localeCompare(b.id));

        console.log('[AI Debug] Filtered chat models:', chatModels.length);
        return chatModels;
    } catch (error) {
        console.error('[AI Debug] Model fetch error:', error);
        return [];
    }
}

export async function fetchGeminiModels(apiKey: string, baseUrl?: string): Promise<ModelInfo[]> {
    const url = baseUrl || 'https://generativelanguage.googleapis.com/v1beta';
    const endpoint = `${url}/models?key=${apiKey.substring(0, 8)}...`;

    console.log('[AI Debug] Fetching Gemini models from:', endpoint.replace(apiKey, apiKey.substring(0, 8) + '...'));

    try {
        const response = await fetch(`${url}/models?key=${apiKey}`);

        console.log('[AI Debug] Model fetch status:', response.status, response.statusText);

        if (!response.ok) {
            const errorText = await response.text();
            console.error('[AI Debug] Model fetch failed:', errorText);
            throw new Error('Failed to fetch models');
        }

        const data = await response.json();
        console.log('[AI Debug] Raw models count:', data.models?.length || 0);

        // Filter to generative models
        const models = (data.models || [])
            .filter((m: { name: string; supportedGenerationMethods?: string[] }) =>
                m.supportedGenerationMethods?.includes('generateContent')
            )
            .map((m: { name: string; displayName?: string }) => ({
                id: m.name.replace('models/', ''),
                name: m.displayName || m.name.replace('models/', ''),
            }));

        console.log('[AI Debug] Filtered generative models:', models.length);
        return models;
    } catch (error) {
        console.error('[AI Debug] Model fetch error:', error);
        return [];
    }
}

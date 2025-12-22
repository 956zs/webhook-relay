// Fetch available models from AI providers

export interface ModelInfo {
    id: string;
    name: string;
}

export async function fetchOpenAIModels(apiKey: string, baseUrl?: string): Promise<ModelInfo[]> {
    const url = baseUrl || 'https://api.openai.com/v1';

    try {
        const response = await fetch(`${url}/models`, {
            headers: {
                'Authorization': `Bearer ${apiKey}`,
            },
        });

        if (!response.ok) {
            throw new Error('Failed to fetch models');
        }

        const data = await response.json();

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

        return chatModels;
    } catch {
        return [];
    }
}

export async function fetchGeminiModels(apiKey: string, baseUrl?: string): Promise<ModelInfo[]> {
    const url = baseUrl || 'https://generativelanguage.googleapis.com/v1beta';

    try {
        const response = await fetch(`${url}/models?key=${apiKey}`);

        if (!response.ok) {
            throw new Error('Failed to fetch models');
        }

        const data = await response.json();

        // Filter to generative models
        const models = (data.models || [])
            .filter((m: { name: string; supportedGenerationMethods?: string[] }) =>
                m.supportedGenerationMethods?.includes('generateContent')
            )
            .map((m: { name: string; displayName?: string }) => ({
                id: m.name.replace('models/', ''),
                name: m.displayName || m.name.replace('models/', ''),
            }));

        return models;
    } catch {
        return [];
    }
}

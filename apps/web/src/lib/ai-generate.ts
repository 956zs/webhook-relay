// AI Template Generation Utility
// This runs client-side to keep API keys in user's browser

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
    fields?: Array<{ name: string; value: string; inline?: boolean }>;
}

const SYSTEM_PROMPT = `You are a Discord embed template generator. Your task is to create an embed configuration that displays webhook payload data beautifully.

RULES:
1. Use {{path.to.value}} syntax for dynamic values from the payload
2. Extract the most important information (title, description, author, etc.)
3. Choose an appropriate color (decimal format: blue=3447003, green=3066993, red=15158332, purple=5814783)
4. Keep it clean and readable
5. Return ONLY valid JSON, no markdown, no explanation

OUTPUT FORMAT:
{
  "title": "{{title}}",
  "description": "{{description}}",
  "color": 5814783,
  "timestamp": true,
  "author": { "name": "{{author.name}}", "iconUrl": "{{author.avatar}}" },
  "footer": { "text": "Webhook Notification" },
  "fields": [
    { "name": "Field Name", "value": "{{field.path}}", "inline": true }
  ]
}`;

export async function generateTemplateWithAI(
    payload: Record<string, unknown>,
    eventType?: string
): Promise<EmbedConfig> {
    const provider = localStorage.getItem('ai_provider') || 'openai';
    const apiKey = localStorage.getItem('ai_api_key');
    const baseUrl = localStorage.getItem('ai_base_url') || '';
    const model = localStorage.getItem('ai_model') || '';

    if (!apiKey) {
        throw new Error('Please configure your AI API key in Settings');
    }

    const userPrompt = `Generate a Discord embed template for this ${eventType ? `${eventType} ` : ''}webhook payload:

${JSON.stringify(payload, null, 2)}

Analyze the structure and create a beautiful embed that shows the most relevant information.`;

    if (provider === 'openai') {
        return generateWithOpenAI(apiKey, userPrompt, baseUrl, model);
    } else if (provider === 'gemini') {
        return generateWithGemini(apiKey, userPrompt, baseUrl, model);
    }

    throw new Error('Unknown AI provider');
}

async function generateWithOpenAI(
    apiKey: string,
    userPrompt: string,
    customBaseUrl: string,
    customModel: string
): Promise<EmbedConfig> {
    const baseUrl = customBaseUrl || 'https://api.openai.com/v1';
    const model = customModel || 'gpt-4o-mini';

    const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model,
            messages: [
                { role: 'system', content: SYSTEM_PROMPT },
                { role: 'user', content: userPrompt },
            ],
            temperature: 0.7,
            max_tokens: 1000,
        }),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error?.message || 'OpenAI API request failed');
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
        throw new Error('No response from OpenAI');
    }

    // Parse JSON from response (handle potential markdown code blocks)
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
        throw new Error('Failed to parse AI response as JSON');
    }

    return JSON.parse(jsonMatch[0]);
}

async function generateWithGemini(
    apiKey: string,
    userPrompt: string,
    customBaseUrl: string,
    customModel: string
): Promise<EmbedConfig> {
    const model = customModel || 'gemini-1.5-flash';
    const baseUrl = customBaseUrl || 'https://generativelanguage.googleapis.com/v1beta';

    const response = await fetch(
        `${baseUrl}/models/${model}:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [
                    {
                        parts: [
                            { text: SYSTEM_PROMPT + '\n\n' + userPrompt },
                        ],
                    },
                ],
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 1000,
                },
            }),
        }
    );

    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error?.message || 'Gemini API request failed');
    }

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!content) {
        throw new Error('No response from Gemini');
    }

    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
        throw new Error('Failed to parse AI response as JSON');
    }

    return JSON.parse(jsonMatch[0]);
}

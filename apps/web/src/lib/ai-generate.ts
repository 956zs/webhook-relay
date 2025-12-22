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

    console.log('[AI Debug] Provider:', provider);
    console.log('[AI Debug] Base URL:', baseUrl || '(default)');
    console.log('[AI Debug] Model:', model || '(default)');
    console.log('[AI Debug] API Key:', apiKey ? `${apiKey.substring(0, 8)}...` : '(not set)');

    if (!apiKey) {
        throw new Error('Please configure your AI API key in Settings');
    }

    const userPrompt = `Generate a Discord embed template for this ${eventType ? `${eventType} ` : ''}webhook payload:

${JSON.stringify(payload, null, 2)}

Analyze the structure and create a beautiful embed that shows the most relevant information.`;

    try {
        if (provider === 'openai') {
            return await generateWithOpenAI(apiKey, userPrompt, baseUrl, model);
        } else if (provider === 'gemini') {
            return await generateWithGemini(apiKey, userPrompt, baseUrl, model);
        }
        throw new Error('Unknown AI provider: ' + provider);
    } catch (error) {
        console.error('[AI Debug] Generation failed:', error);
        throw error;
    }
}

async function generateWithOpenAI(
    apiKey: string,
    userPrompt: string,
    customBaseUrl: string,
    customModel: string
): Promise<EmbedConfig> {
    const baseUrl = customBaseUrl || 'https://api.openai.com/v1';
    const model = customModel || 'gpt-4o-mini';
    const endpoint = `${baseUrl}/chat/completions`;

    console.log('[AI Debug] OpenAI endpoint:', endpoint);
    console.log('[AI Debug] OpenAI model:', model);

    const requestBody = {
        model,
        messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 1000,
    };

    console.log('[AI Debug] Request body:', JSON.stringify(requestBody, null, 2).substring(0, 500) + '...');

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify(requestBody),
    });

    console.log('[AI Debug] Response status:', response.status, response.statusText);

    if (!response.ok) {
        const errorText = await response.text();
        console.error('[AI Debug] Error response:', errorText);
        try {
            const error = JSON.parse(errorText);
            throw new Error(`OpenAI API error (${response.status}): ${error.error?.message || errorText}`);
        } catch {
            throw new Error(`OpenAI API error (${response.status}): ${errorText}`);
        }
    }

    const data = await response.json();
    console.log('[AI Debug] Response data:', JSON.stringify(data).substring(0, 500) + '...');

    const content = data.choices?.[0]?.message?.content;

    if (!content) {
        console.error('[AI Debug] No content in response:', data);
        throw new Error('No response from OpenAI - check console for details');
    }

    console.log('[AI Debug] AI response content:', content);

    // Parse JSON from response (handle potential markdown code blocks)
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
        console.error('[AI Debug] Failed to parse JSON from:', content);
        throw new Error('Failed to parse AI response as JSON - check console for raw response');
    }

    const parsed = JSON.parse(jsonMatch[0]);
    console.log('[AI Debug] Parsed embed config:', parsed);
    return parsed;
}

async function generateWithGemini(
    apiKey: string,
    userPrompt: string,
    customBaseUrl: string,
    customModel: string
): Promise<EmbedConfig> {
    const model = customModel || 'gemini-1.5-flash';
    const baseUrl = customBaseUrl || 'https://generativelanguage.googleapis.com/v1beta';
    const endpoint = `${baseUrl}/models/${model}:generateContent?key=${apiKey.substring(0, 8)}...`;

    console.log('[AI Debug] Gemini endpoint:', endpoint.replace(apiKey, apiKey.substring(0, 8) + '...'));
    console.log('[AI Debug] Gemini model:', model);

    const requestBody = {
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
    };

    console.log('[AI Debug] Request body:', JSON.stringify(requestBody, null, 2).substring(0, 500) + '...');

    const response = await fetch(
        `${baseUrl}/models/${model}:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody),
        }
    );

    console.log('[AI Debug] Response status:', response.status, response.statusText);

    if (!response.ok) {
        const errorText = await response.text();
        console.error('[AI Debug] Error response:', errorText);
        try {
            const error = JSON.parse(errorText);
            throw new Error(`Gemini API error (${response.status}): ${error.error?.message || errorText}`);
        } catch {
            throw new Error(`Gemini API error (${response.status}): ${errorText}`);
        }
    }

    const data = await response.json();
    console.log('[AI Debug] Response data:', JSON.stringify(data).substring(0, 500) + '...');

    const content = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!content) {
        console.error('[AI Debug] No content in response:', data);
        throw new Error('No response from Gemini - check console for details');
    }

    console.log('[AI Debug] AI response content:', content);

    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
        console.error('[AI Debug] Failed to parse JSON from:', content);
        throw new Error('Failed to parse AI response as JSON - check console for raw response');
    }

    const parsed = JSON.parse(jsonMatch[0]);
    console.log('[AI Debug] Parsed embed config:', parsed);
    return parsed;
}

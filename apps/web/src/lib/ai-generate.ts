// AI Template Generation Utility
// Now uses backend proxy to bypass CORS issues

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

    const eventTypeInfo = eventType ? `\nEvent Type: ${eventType}\n` : '';
    const userPrompt = `Generate a Discord embed template for this webhook payload.
${eventTypeInfo}
Payload:
${JSON.stringify(payload, null, 2)}

Analyze the structure and create a beautiful embed that shows the most relevant information.${eventType ? ` This is a ${eventType} event, so tailor the embed accordingly.` : ''}`;

    const fullPrompt = SYSTEM_PROMPT + '\n\n' + userPrompt;

    try {
        console.log('[AI Debug] Using backend proxy to bypass CORS...');

        // Use backend proxy to avoid CORS issues
        const response = await fetch('/api/ai/generate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                provider,
                apiKey,
                baseUrl,
                model,
                // For OpenAI
                messages: [
                    { role: 'system', content: SYSTEM_PROMPT },
                    { role: 'user', content: userPrompt },
                ],
                // For Gemini
                prompt: fullPrompt,
            }),
        });

        console.log('[AI Debug] Proxy response status:', response.status);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error('[AI Debug] Proxy error:', errorData);
            throw new Error(errorData.error || `API error (${response.status})`);
        }

        const data = await response.json();
        console.log('[AI Debug] Proxy response:', JSON.stringify(data).substring(0, 500) + '...');

        // Extract content based on provider
        let content: string;
        if (provider === 'openai') {
            content = data.choices?.[0]?.message?.content;
        } else if (provider === 'gemini') {
            content = data.candidates?.[0]?.content?.parts?.[0]?.text;
        } else {
            throw new Error('Unknown provider');
        }

        if (!content) {
            console.error('[AI Debug] No content in response:', data);
            throw new Error('No response from AI - check console for details');
        }

        console.log('[AI Debug] AI response content:', content);

        // Parse JSON from response
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            console.error('[AI Debug] Failed to parse JSON from:', content);
            throw new Error('Failed to parse AI response as JSON');
        }

        const parsed = JSON.parse(jsonMatch[0]);
        console.log('[AI Debug] Parsed embed config:', parsed);
        return parsed;
    } catch (error) {
        console.error('[AI Debug] Generation failed:', error);
        throw error;
    }
}

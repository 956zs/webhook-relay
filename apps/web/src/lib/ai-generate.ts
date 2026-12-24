// AI Template Generation Utility
// Now uses backend proxy to bypass CORS issues

import type { EmbedConfig } from '@/lib/embed';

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

    const eventTypeInfo = eventType ? `\nEvent Type: ${eventType}\n` : '';
    const userPrompt = `Generate a Discord embed template for this webhook payload.
${eventTypeInfo}
Payload:
${JSON.stringify(payload, null, 2)}

Analyze the structure and create a beautiful embed that shows the most relevant information.${eventType ? ` This is a ${eventType} event, so tailor the embed accordingly.` : ''}`;

    const fullPrompt = SYSTEM_PROMPT + '\n\n' + userPrompt;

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

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `API error (${response.status})`);
    }

    const data = await response.json();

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
        throw new Error('No response from AI');
    }

    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
        throw new Error('Failed to parse AI response as JSON');
    }

    return JSON.parse(jsonMatch[0]);
}

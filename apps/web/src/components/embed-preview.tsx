'use client';

interface EmbedConfig {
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

interface EmbedPreviewProps {
    config: EmbedConfig;
    data: Record<string, unknown>;
}

export function EmbedPreview({ config, data }: EmbedPreviewProps) {
    const resolveVariable = (template: string | undefined): string => {
        if (!template) return '';

        return template.replace(/\{\{([^}]+)\}\}/g, (_, path) => {
            const value = getNestedValue(data, path.trim());
            return value !== undefined ? String(value) : `{{${path}}}`;
        });
    };

    const color = config.color || 5814783;
    const colorHex = `#${color.toString(16).padStart(6, '0')}`;

    return (
        <div className="bg-[#313338] rounded-lg p-4">
            {/* Discord-style embed */}
            <div
                className="bg-[#2b2d31] rounded-[4px] overflow-hidden border-l-4"
                style={{ borderLeftColor: colorHex }}
            >
                <div className="p-3 space-y-2">
                    {/* Author */}
                    {config.author?.name && (
                        <div className="flex items-center gap-2">
                            {config.author.iconUrl && (
                                <div className="w-6 h-6 rounded-full bg-slate-600" />
                            )}
                            <span className="text-xs text-slate-300 font-medium">
                                {resolveVariable(config.author.name)}
                            </span>
                        </div>
                    )}

                    {/* Title */}
                    {config.title && (
                        <div className="text-[#00a8fc] font-semibold text-sm hover:underline cursor-pointer">
                            {resolveVariable(config.title)}
                        </div>
                    )}

                    {/* Description */}
                    {config.description && (
                        <div className="text-slate-300 text-sm whitespace-pre-wrap">
                            {resolveVariable(config.description)}
                        </div>
                    )}

                    {/* Fields */}
                    {config.fields && config.fields.length > 0 && (
                        <div
                            className="grid gap-2 mt-2"
                            style={{
                                gridTemplateColumns: config.fields.some((f) => f.inline)
                                    ? 'repeat(3, 1fr)'
                                    : '1fr',
                            }}
                        >
                            {config.fields.map((field, index) => (
                                <div
                                    key={index}
                                    className={field.inline ? '' : 'col-span-3'}
                                >
                                    <div className="text-xs font-semibold text-slate-200">
                                        {resolveVariable(field.name)}
                                    </div>
                                    <div className="text-sm text-slate-400">
                                        {resolveVariable(field.value)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Image */}
                    {config.image?.url && (
                        <div className="mt-2">
                            <div className="w-full h-32 bg-slate-600 rounded" />
                        </div>
                    )}

                    {/* Footer */}
                    {(config.footer?.text || config.timestamp) && (
                        <div className="flex items-center gap-2 mt-2 text-xs text-slate-500">
                            {config.footer?.iconUrl && (
                                <div className="w-5 h-5 rounded-full bg-slate-600" />
                            )}
                            {config.footer?.text && (
                                <span>{resolveVariable(config.footer.text)}</span>
                            )}
                            {config.footer?.text && config.timestamp && <span>•</span>}
                            {config.timestamp && (
                                <span>{new Date().toLocaleString()}</span>
                            )}
                        </div>
                    )}
                </div>

                {/* Thumbnail */}
                {config.thumbnail?.url && (
                    <div className="absolute top-3 right-3 w-20 h-20 bg-slate-600 rounded" />
                )}
            </div>
        </div>
    );
}

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
    const keys = path.replace(/\[(\d+)\]/g, '.$1').split('.');
    let current: unknown = obj;

    for (const key of keys) {
        if (current === null || current === undefined) return undefined;
        if (typeof current !== 'object') return undefined;
        current = (current as Record<string, unknown>)[key];
    }

    return current;
}

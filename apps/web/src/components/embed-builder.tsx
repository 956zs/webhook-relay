'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Plus, Trash2, GripVertical } from 'lucide-react';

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

interface EmbedBuilderProps {
    config: EmbedConfig;
    onChange: (config: EmbedConfig) => void;
    onFieldFocus?: (fieldName: string | null) => void;
}

export function EmbedBuilder({ config, onChange, onFieldFocus }: EmbedBuilderProps) {
    const updateConfig = (updates: Partial<EmbedConfig>) => {
        onChange({ ...config, ...updates });
    };

    const addField = () => {
        const fields = [...(config.fields || []), { name: '', value: '', inline: false }];
        updateConfig({ fields });
    };

    const updateField = (index: number, updates: Partial<{ name: string; value: string; inline: boolean }>) => {
        const fields = [...(config.fields || [])];
        fields[index] = { ...fields[index], ...updates };
        updateConfig({ fields });
    };

    const removeField = (index: number) => {
        const fields = (config.fields || []).filter((_, i) => i !== index);
        updateConfig({ fields });
    };

    return (
        <div className="space-y-4">
            {/* Title */}
            <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                    id="title"
                    placeholder="{{payload.title}} or static text..."
                    value={config.title || ''}
                    onChange={(e) => updateConfig({ title: e.target.value })}
                    onFocus={() => onFieldFocus?.('title')}
                    onBlur={() => onFieldFocus?.(null)}
                    className="bg-slate-900 border-slate-700"
                />
            </div>

            {/* Description */}
            <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                    id="description"
                    placeholder="{{payload.message}} or static text..."
                    value={config.description || ''}
                    onChange={(e) => updateConfig({ description: e.target.value })}
                    onFocus={() => onFieldFocus?.('description')}
                    onBlur={() => onFieldFocus?.(null)}
                    className="bg-slate-900 border-slate-700 min-h-[80px]"
                />
            </div>

            {/* Color */}
            <div className="space-y-2">
                <Label>Color</Label>
                <div className="flex gap-2">
                    {[
                        { color: 5814783, label: 'Purple' },
                        { color: 3066993, label: 'Green' },
                        { color: 15158332, label: 'Red' },
                        { color: 3447003, label: 'Blue' },
                        { color: 16776960, label: 'Yellow' },
                    ].map(({ color, label }) => (
                        <button
                            key={color}
                            className={`w-8 h-8 rounded-full border-2 transition-transform ${config.color === color ? 'border-white scale-110' : 'border-transparent'
                                }`}
                            style={{ backgroundColor: `#${color.toString(16).padStart(6, '0')}` }}
                            title={label}
                            onClick={() => updateConfig({ color })}
                        />
                    ))}
                    <input
                        type="color"
                        value={config.color ? `#${config.color.toString(16).padStart(6, '0')}` : '#5865F2'}
                        onChange={(e) => updateConfig({ color: parseInt(e.target.value.slice(1), 16) })}
                        className="w-8 h-8 rounded border-0 cursor-pointer"
                    />
                </div>
            </div>

            {/* Timestamp */}
            <label className="flex items-center gap-2">
                <input
                    type="checkbox"
                    checked={config.timestamp || false}
                    onChange={(e) => updateConfig({ timestamp: e.target.checked })}
                    className="rounded border-slate-700"
                />
                <span className="text-slate-300 text-sm">Include Timestamp</span>
            </label>

            {/* Author */}
            <div className="space-y-2">
                <Label>Author (optional)</Label>
                <Input
                    placeholder="Author name..."
                    value={config.author?.name || ''}
                    onChange={(e) => updateConfig({ author: { ...config.author, name: e.target.value } })}
                    className="bg-slate-900 border-slate-700"
                />
            </div>

            {/* Footer */}
            <div className="space-y-2">
                <Label>Footer (optional)</Label>
                <Input
                    placeholder="Footer text..."
                    value={config.footer?.text || ''}
                    onChange={(e) => updateConfig({ footer: { ...config.footer, text: e.target.value } })}
                    className="bg-slate-900 border-slate-700"
                />
            </div>

            {/* Fields */}
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <Label>Fields</Label>
                    <Button variant="ghost" size="sm" onClick={addField} className="text-purple-400 gap-1">
                        <Plus className="w-4 h-4" />
                        Add Field
                    </Button>
                </div>
                <div className="space-y-2">
                    {(config.fields || []).map((field, index) => (
                        <div
                            key={index}
                            className="p-3 bg-slate-900/50 rounded-lg border border-slate-700 space-y-2"
                        >
                            <div className="flex gap-2">
                                <div className="flex items-center text-slate-500">
                                    <GripVertical className="w-4 h-4" />
                                </div>
                                <Input
                                    placeholder="Field name"
                                    value={field.name}
                                    onChange={(e) => updateField(index, { name: e.target.value })}
                                    className="bg-slate-800 border-slate-600 flex-1"
                                />
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeField(index)}
                                    className="text-red-400 hover:text-red-300 px-2"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </div>
                            <Input
                                placeholder="Field value (use {{variable}})"
                                value={field.value}
                                onChange={(e) => updateField(index, { value: e.target.value })}
                                className="bg-slate-800 border-slate-600"
                            />
                            <label className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={field.inline || false}
                                    onChange={(e) => updateField(index, { inline: e.target.checked })}
                                    className="rounded border-slate-700"
                                />
                                <span className="text-slate-400 text-xs">Inline</span>
                            </label>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

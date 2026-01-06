'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
                    className="bg-background border-border"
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
                    className="bg-background border-border min-h-[80px]"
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
                            className={`w-8 h-8 rounded-full border-2 transition-transform ${config.color === color ? 'border-foreground scale-110' : 'border-transparent'
                                }`}
                            style={{ backgroundColor: `#${color.toString(16).padStart(6, '0')}` }}
                            title={label}
                            onClick={() => updateConfig({ color })}
                        />
                    ))}
                    <input
                        type="color"
                        value={config.color ? `#${config.color.toString(16).padStart(6, '0')}` : '#6b7280'}
                        onChange={(e) => updateConfig({ color: parseInt(e.target.value.slice(1), 16) })}
                        className="w-8 h-8 rounded border-0 cursor-pointer"
                    />
                </div>
            </div>

            {/* Timestamp */}
            <div className="flex items-center gap-2">
                <Checkbox
                    id="timestamp"
                    checked={config.timestamp || false}
                    onCheckedChange={(checked) => updateConfig({ timestamp: checked === true })}
                />
                <Label htmlFor="timestamp" className="text-muted-foreground text-sm cursor-pointer">Include Timestamp</Label>
            </div>

            {/* URL */}
            <div className="space-y-2">
                <Label>Title URL (optional)</Label>
                <Input
                    placeholder="https://example.com/{{slug}}"
                    value={config.url || ''}
                    onChange={(e) => updateConfig({ url: e.target.value })}
                    className="bg-background border-border"
                />
            </div>

            {/* Author Section */}
            <div className="space-y-3 p-3 bg-background/30 rounded-lg border border-border/50">
                <Label className="text-muted-foreground">Author (optional)</Label>
                <div className="grid grid-cols-2 gap-2">
                    <Input
                        placeholder="Author name..."
                        value={config.author?.name || ''}
                        onChange={(e) => updateConfig({ author: { ...config.author, name: e.target.value } })}
                        className="bg-background border-border"
                    />
                    <Input
                        placeholder="Author URL..."
                        value={config.author?.url || ''}
                        onChange={(e) => updateConfig({ author: { ...config.author, url: e.target.value } })}
                        className="bg-background border-border"
                    />
                </div>
                <Input
                    placeholder="Author icon URL..."
                    value={config.author?.iconUrl || ''}
                    onChange={(e) => updateConfig({ author: { ...config.author, iconUrl: e.target.value } })}
                    className="bg-background border-border"
                />
            </div>

            {/* Footer Section */}
            <div className="space-y-3 p-3 bg-background/30 rounded-lg border border-border/50">
                <Label className="text-muted-foreground">Footer (optional)</Label>
                <div className="grid grid-cols-2 gap-2">
                    <Input
                        placeholder="Footer text..."
                        value={config.footer?.text || ''}
                        onChange={(e) => updateConfig({ footer: { ...config.footer, text: e.target.value } })}
                        className="bg-background border-border"
                    />
                    <Input
                        placeholder="Footer icon URL..."
                        value={config.footer?.iconUrl || ''}
                        onChange={(e) => updateConfig({ footer: { ...config.footer, iconUrl: e.target.value } })}
                        className="bg-background border-border"
                    />
                </div>
            </div>

            {/* Images Section */}
            <div className="space-y-3 p-3 bg-background/30 rounded-lg border border-border/50">
                <Label className="text-muted-foreground">Images (optional)</Label>
                <div className="space-y-2">
                    <Input
                        placeholder="Thumbnail URL (small image on right)..."
                        value={config.thumbnail?.url || ''}
                        onChange={(e) => updateConfig({ thumbnail: { url: e.target.value } })}
                        className="bg-background border-border"
                    />
                    <Input
                        placeholder="Image URL (large image at bottom)..."
                        value={config.image?.url || ''}
                        onChange={(e) => updateConfig({ image: { url: e.target.value } })}
                        className="bg-background border-border"
                    />
                </div>
            </div>

            {/* Fields */}
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <Label>Fields</Label>
                    <Button variant="ghost" size="sm" onClick={addField} className="text-primary gap-1">
                        <Plus className="w-4 h-4" />
                        Add Field
                    </Button>
                </div>
                <div className="space-y-2">
                    {(config.fields || []).map((field, index) => (
                        <div
                            key={index}
                            className="p-3 bg-background/50 rounded-lg border border-border space-y-2"
                        >
                            <div className="flex gap-2">
                                <div className="flex items-center text-muted-foreground">
                                    <GripVertical className="w-4 h-4" />
                                </div>
                                <Input
                                    placeholder="Field name"
                                    value={field.name}
                                    onChange={(e) => updateField(index, { name: e.target.value })}
                                    className="bg-input border-border flex-1"
                                />
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeField(index)}
                                    className="text-destructive hover:text-destructive/80 px-2"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </div>
                            <Input
                                placeholder="Field value (use {{variable}})"
                                value={field.value}
                                onChange={(e) => updateField(index, { value: e.target.value })}
                                className="bg-input border-border"
                            />
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id={`inline-${index}`}
                                    checked={field.inline || false}
                                    onCheckedChange={(checked) => updateField(index, { inline: checked === true })}
                                />
                                <Label htmlFor={`inline-${index}`} className="text-muted-foreground text-xs cursor-pointer">Inline</Label>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

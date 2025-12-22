'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getTemplate, updateTemplate, type Template } from '@/lib/api';
import { generateTemplateWithAI } from '@/lib/ai-generate';
import { toast } from 'sonner';
import { ArrowLeft, Sparkles, Save, Loader2 } from 'lucide-react';
import { JsonTreeViewer } from '@/components/json-tree-viewer';
import { EmbedBuilder } from '@/components/embed-builder';
import { EmbedPreview } from '@/components/embed-preview';
import { LogSampleSelector } from '@/components/log-sample-selector';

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

export default function EditTemplatePage({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params);
    const router = useRouter();
    const [template, setTemplate] = useState<Template | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);

    // Form state
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [eventType, setEventType] = useState('');
    const [embedConfig, setEmbedConfig] = useState<EmbedConfig>({});
    const [samplePayload, setSamplePayload] = useState<Record<string, unknown>>({
        title: 'Example Title',
        description: 'This is an example description',
        author: {
            name: 'John Doe',
            avatar: 'https://example.com/avatar.png'
        },
        url: 'https://example.com/post/123',
        createdAt: new Date().toISOString(),
    });

    useEffect(() => {
        loadData();
    }, [resolvedParams.id]);

    async function loadData() {
        const res = await getTemplate(resolvedParams.id);
        if (res.success && res.data) {
            const t = res.data;
            setTemplate(t);
            setName(t.name);
            setDescription(t.description);
            setEventType(t.eventType || '');
            try {
                setEmbedConfig(JSON.parse(t.embedConfig));
            } catch {
                setEmbedConfig({});
            }
        } else {
            toast.error('Template not found');
            router.push('/templates');
        }
        setIsLoading(false);
    }

    function handleVariableClick(path: string) {
        const variable = `{{${path}}}`;
        navigator.clipboard.writeText(variable);
        toast.success(`Copied ${variable} to clipboard`);
    }

    async function handleSave() {
        if (!name.trim()) {
            toast.error('Please enter a template name');
            return;
        }

        setIsSaving(true);
        const res = await updateTemplate(resolvedParams.id, {
            name,
            description,
            eventType: eventType || undefined,
            embedConfig: JSON.stringify(embedConfig),
        });

        if (res.success) {
            toast.success('Template saved!');
        } else {
            toast.error(res.error || 'Failed to save template');
        }
        setIsSaving(false);
    }

    async function handleAIGenerate() {
        if (Object.keys(samplePayload).length === 0) {
            toast.error('Please add a sample payload first');
            return;
        }

        const apiKey = localStorage.getItem('ai_api_key');
        if (!apiKey) {
            toast.error('Please configure your AI API key in Settings');
            return;
        }

        setIsGenerating(true);
        try {
            const generated = await generateTemplateWithAI(samplePayload);
            setEmbedConfig(generated);
            toast.success('Template generated successfully!');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Failed to generate template');
        }
        setIsGenerating(false);
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
            </div>
        );
    }

    if (!template) {
        return null;
    }

    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" onClick={() => router.push('/templates')}>
                        <ArrowLeft className="w-4 h-4" />
                    </Button>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-white">Edit Template</h1>
                        <p className="text-slate-400 mt-1 text-sm sm:text-base">{template.name}</p>
                    </div>
                </div>
                <div className="flex gap-2 w-full sm:w-auto flex-wrap">
                    <Button
                        variant="outline"
                        size="sm"
                        className="gap-2 border-purple-500/50 text-purple-400 hover:bg-purple-500/10"
                        onClick={handleAIGenerate}
                        disabled={isGenerating || template.isBuiltin}
                    >
                        {isGenerating ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Sparkles className="w-4 h-4" />
                        )}
                        <span className="hidden sm:inline">{isGenerating ? 'Generating...' : 'AI Generate'}</span>
                        <span className="sm:hidden">{isGenerating ? '...' : 'AI'}</span>
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={isSaving || template.isBuiltin}
                        size="sm"
                        className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 gap-2"
                    >
                        <Save className="w-4 h-4" />
                        <span className="hidden sm:inline">{isSaving ? 'Saving...' : 'Save Template'}</span>
                        <span className="sm:hidden">{isSaving ? '...' : 'Save'}</span>
                    </Button>
                </div>
            </div>

            {template.isBuiltin && (
                <Card className="border-yellow-500/50 bg-yellow-500/10">
                    <CardContent className="py-4">
                        <p className="text-yellow-400 font-medium">
                            This is a built-in template and cannot be modified. You can duplicate it to create a custom version.
                        </p>
                    </CardContent>
                </Card>
            )}

            {/* Basic Info */}
            <Card className="border-slate-700/50 bg-slate-800/30">
                <CardHeader>
                    <CardTitle className="text-white">Template Info</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">Template Name *</Label>
                            <Input
                                id="name"
                                placeholder="e.g., Blog Post Notification"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="bg-slate-800 border-slate-700"
                                disabled={template.isBuiltin}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="eventType">Event Type</Label>
                            <Input
                                id="eventType"
                                placeholder="e.g., push, issues.opened"
                                value={eventType}
                                onChange={(e) => setEventType(e.target.value)}
                                className="bg-slate-800 border-slate-700"
                                disabled={template.isBuiltin}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="description">Description</Label>
                            <Input
                                id="description"
                                placeholder="Optional description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="bg-slate-800 border-slate-700"
                                disabled={template.isBuiltin}
                            />
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="grid lg:grid-cols-2 gap-6">
                {/* Left Panel: Sample Payload */}
                <Card className="border-slate-700/50 bg-slate-800/30">
                    <CardHeader className="flex flex-row items-start justify-between">
                        <div>
                            <CardTitle className="text-white text-lg">Sample Payload</CardTitle>
                            <CardDescription>
                                Paste a sample JSON or click a property to copy its variable.
                            </CardDescription>
                        </div>
                        <LogSampleSelector onSelect={(payload, detectedEventType) => {
                            setSamplePayload(payload);
                            if (detectedEventType) {
                                setEventType(detectedEventType);
                            }
                        }} />
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Textarea
                            className="font-mono text-sm bg-slate-900 border-slate-700 min-h-[120px]"
                            placeholder='{"title": "Hello", "author": {"name": "John"}}'
                            value={JSON.stringify(samplePayload, null, 2)}
                            onChange={(e) => {
                                try {
                                    setSamplePayload(JSON.parse(e.target.value));
                                } catch {
                                    // ignore parse errors while typing
                                }
                            }}
                        />
                        <div className="border-t border-slate-700 pt-4">
                            <p className="text-slate-500 text-sm mb-2">Property Tree (click to copy variable):</p>
                            {Object.keys(samplePayload).length > 0 ? (
                                <JsonTreeViewer
                                    data={samplePayload}
                                    onPropertyClick={handleVariableClick}
                                />
                            ) : (
                                <p className="text-slate-400 text-sm">Paste JSON above to see property tree</p>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Right Panel: Embed Builder & Preview */}
                <div className="space-y-4">
                    <Card className="border-slate-700/50 bg-slate-800/30">
                        <CardHeader>
                            <CardTitle className="text-white text-lg">Embed Builder</CardTitle>
                            <CardDescription>
                                Configure your Discord embed. Use {'{{path}}'} syntax for variables.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <EmbedBuilder
                                config={embedConfig}
                                onChange={template.isBuiltin ? () => { } : setEmbedConfig}
                            />
                        </CardContent>
                    </Card>

                    <Card className="border-slate-700/50 bg-slate-800/30">
                        <CardHeader>
                            <CardTitle className="text-white text-lg">Preview</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <EmbedPreview config={embedConfig} data={samplePayload} />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}

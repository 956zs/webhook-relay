'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { getEndpoint, updateEndpoint, getTemplates, createTemplate, getLogs, type Endpoint, type Template } from '@/lib/api';
import { Camera } from 'lucide-react';
import { toast } from 'sonner';
import { JsonTreeViewer } from '@/components/json-tree-viewer';
import { EmbedBuilder } from '@/components/embed-builder';
import { EmbedPreview } from '@/components/embed-preview';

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

export default function EndpointEditPage({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params);
    const router = useRouter();
    const [endpoint, setEndpoint] = useState<Endpoint | null>(null);
    const [templates, setTemplates] = useState<Template[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    // Template creation state
    const [isCreateTemplateOpen, setIsCreateTemplateOpen] = useState(false);
    const [newTemplateName, setNewTemplateName] = useState('');

    // Form state
    const [name, setName] = useState('');
    const [slug, setSlug] = useState('');
    const [discordWebhookUrl, setDiscordWebhookUrl] = useState('');
    const [secretToken, setSecretToken] = useState('');
    const [isActive, setIsActive] = useState(true);
    const [captureMode, setCaptureMode] = useState(false);
    const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);

    // Event-based template routing
    const [eventTemplates, setEventTemplates] = useState<Record<string, string>>({});
    const [ignoredEvents, setIgnoredEvents] = useState<string[]>([]);
    const [newEventType, setNewEventType] = useState('');
    const [newEventTemplateId, setNewEventTemplateId] = useState('');
    const [newIgnoredEvent, setNewIgnoredEvent] = useState('');
    const [knownEventTypes, setKnownEventTypes] = useState<string[]>([]);

    // Embed builder state
    const [embedConfig, setEmbedConfig] = useState<EmbedConfig>({});
    const [samplePayload, setSamplePayload] = useState<Record<string, unknown>>({});
    const [focusedField, setFocusedField] = useState<string | null>(null);

    useEffect(() => {
        loadData();
    }, [resolvedParams.id]);

    async function loadData() {
        const [endpointRes, templatesRes] = await Promise.all([
            getEndpoint(resolvedParams.id),
            getTemplates(),
        ]);

        if (endpointRes.success && endpointRes.data) {
            const ep = endpointRes.data;
            setEndpoint(ep);
            setName(ep.name);
            setSlug(ep.slug);
            setDiscordWebhookUrl(ep.discordWebhookUrl);
            setSecretToken(ep.secretToken || '');
            setIsActive(ep.isActive);
            setCaptureMode(ep.captureMode);
            setSelectedTemplateId(ep.templateId);

            // Parse event templates
            if (ep.eventTemplates) {
                try {
                    setEventTemplates(JSON.parse(ep.eventTemplates));
                } catch {
                    // ignore parse errors
                }
            }

            // Parse ignored events
            if (ep.ignoredEvents) {
                try {
                    setIgnoredEvents(JSON.parse(ep.ignoredEvents));
                } catch {
                    // ignore parse errors
                }
            }

            if (ep.capturedPayload) {
                try {
                    setSamplePayload(JSON.parse(ep.capturedPayload));
                } catch {
                    // ignore parse errors
                }
            }
        }

        if (templatesRes.success && templatesRes.data) {
            setTemplates(templatesRes.data);

            // Load template config if selected
            if (endpointRes.data?.templateId) {
                const template = templatesRes.data.find((t) => t.id === endpointRes.data!.templateId);
                if (template) {
                    try {
                        setEmbedConfig(JSON.parse(template.embedConfig));
                    } catch {
                        // ignore parse errors
                    }
                }
            }
        }

        // Fetch logs to extract known event types
        if (endpointRes.data) {
            const logsRes = await getLogs({ endpointId: endpointRes.data.id, limit: 100 });
            if (logsRes.success && logsRes.data) {
                const eventTypes = new Set<string>();
                for (const log of logsRes.data) {
                    if (log.requestHeaders) {
                        try {
                            const headers = JSON.parse(log.requestHeaders);
                            const eventType = headers['x-webhook-event'] || headers['X-Webhook-Event'];
                            if (eventType) {
                                eventTypes.add(eventType);
                            }
                        } catch {
                            // ignore parse errors
                        }
                    }
                }
                setKnownEventTypes(Array.from(eventTypes).sort());
            }
        }

        setIsLoading(false);
    }

    async function handleSave() {
        setIsSaving(true);

        const res = await updateEndpoint(resolvedParams.id, {
            name,
            slug,
            discordWebhookUrl,
            secretToken: secretToken || null,
            isActive,
            captureMode,
            templateId: selectedTemplateId,
            eventTemplates: Object.keys(eventTemplates).length > 0 ? JSON.stringify(eventTemplates) : null,
            ignoredEvents: ignoredEvents.length > 0 ? JSON.stringify(ignoredEvents) : null,
        });

        if (res.success) {
            toast.success('Endpoint saved!');
        } else {
            toast.error(res.error || 'Failed to save');
        }
        setIsSaving(false);
    }

    async function handleCreateTemplate() {
        if (!newTemplateName.trim()) {
            toast.error('請為您的範本命名。');
            return;
        }

        const res = await createTemplate({
            name: newTemplateName,
            description: 'Created for ' + name,
            embedConfig: JSON.stringify(embedConfig),
        });

        if (res.success && res.data) {
            toast.success('範本已建立並套用！');
            setSelectedTemplateId(res.data.id);
            setCaptureMode(false);
            setTemplates([...templates, res.data]);
            setIsCreateTemplateOpen(false);
            setNewTemplateName('');

            // Save endpoint with new template
            await updateEndpoint(resolvedParams.id, {
                templateId: res.data.id,
                captureMode: false,
            });
        } else {
            toast.error(res.error || 'Failed to create template');
        }
    }

    function handleVariableClick(path: string) {
        const variable = `{{${path}}}`;
        // This would insert the variable into the focused field
        // For now, just copy to clipboard
        navigator.clipboard.writeText(variable);
        toast.success(`Copied ${variable} to clipboard`);
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <div className="animate-pulse text-primary">Loading...</div>
            </div>
        );
    }

    if (!endpoint) {
        return (
            <div className="text-center py-12">
                <p className="text-muted-foreground">找不到此端點。它可能已被刪除或連結有誤。</p>
                <Button variant="link" onClick={() => router.push('/endpoints')}>
                    返回端點列表
                </Button>
            </div>
        );
    }

    const apiBase = typeof window !== 'undefined' ? window.location.origin : '';

    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                    <h1 className="text-2xl sm:text-3xl font-bold text-foreground truncate">{endpoint.name}</h1>
                    <p className="text-muted-foreground mt-1 font-mono text-xs sm:text-sm break-all">
                        {apiBase}/hook/{endpoint.slug}
                    </p>
                </div>
                <div className="flex gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => router.push('/endpoints')}>
                        Back
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={isSaving}
                        size="sm"
                    >
                        {isSaving ? 'Saving...' : 'Save'}
                    </Button>
                </div>
            </div>

            <Tabs defaultValue={endpoint.capturedPayload ? 'template' : 'settings'} className="space-y-6">
                <TabsList className="bg-secondary/50 flex-wrap h-auto gap-1 p-1">
                    <TabsTrigger value="settings" className="text-sm">Settings</TabsTrigger>
                    <TabsTrigger value="template" className="text-sm">
                        <span className="hidden sm:inline">Template Builder</span>
                        <span className="sm:hidden">Template</span>
                        {endpoint.capturedPayload && captureMode && (
                            <Badge className="ml-1 sm:ml-2 bg-yellow-500/20 text-yellow-400 text-xs">Config</Badge>
                        )}
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="settings" className="space-y-4">
                    <Card className="border-border bg-card/30">
                        <CardHeader>
                            <CardTitle className="text-foreground">Endpoint Settings</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Name</Label>
                                    <Input
                                        id="name"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="bg-input border border-border"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="slug">Slug</Label>
                                    <Input
                                        id="slug"
                                        value={slug}
                                        onChange={(e) => setSlug(e.target.value)}
                                        className="bg-input border border-border"
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="discordWebhookUrl">Discord Webhook URL</Label>
                                <Input
                                    id="discordWebhookUrl"
                                    value={discordWebhookUrl}
                                    onChange={(e) => setDiscordWebhookUrl(e.target.value)}
                                    className="bg-input border border-border"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="secretToken">Secret Token (optional)</Label>
                                <Input
                                    id="secretToken"
                                    type="password"
                                    placeholder="Leave empty to disable"
                                    value={secretToken}
                                    onChange={(e) => setSecretToken(e.target.value)}
                                    className="bg-input border border-border"
                                />
                                <p className="text-xs text-muted-foreground">
                                    If set, incoming requests must include X-Webhook-Secret header
                                </p>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="templateId">Default Template</Label>
                                <select
                                    id="templateId"
                                    value={selectedTemplateId || ''}
                                    onChange={(e) => setSelectedTemplateId(e.target.value || null)}
                                    className="w-full bg-input border border-border rounded-lg px-3 py-2 text-muted-foreground"
                                >
                                    <option value="">No Template (passthrough)</option>
                                    {templates.map((template) => (
                                        <option key={template.id} value={template.id}>
                                            {template.name}
                                            {template.eventType ? ` (${template.eventType})` : ''}
                                        </option>
                                    ))}
                                </select>
                                <p className="text-xs text-muted-foreground">
                                    Fallback template when no event-specific mapping is found
                                </p>
                            </div>

                            {/* Event-Template Mapping */}
                            <div className="space-y-4 pt-4 border-t border-border">
                                <div>
                                    <Label className="text-base">Event Routing</Label>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        Route different event types to different templates based on X-Webhook-Event header
                                    </p>
                                </div>

                                {/* Existing mappings */}
                                {Object.keys(eventTemplates).length > 0 && (
                                    <div className="space-y-2">
                                        {Object.entries(eventTemplates).map(([eventType, templateId]) => {
                                            const template = templates.find(t => t.id === templateId);
                                            return (
                                                <div key={eventType} className="flex items-center justify-between bg-secondary/50 rounded-lg px-3 py-2">
                                                    <div className="flex items-center gap-3">
                                                        <code className="text-sm text-primary bg-primary/10 px-2 py-0.5 rounded">{eventType}</code>
                                                        <span className="text-muted-foreground">→</span>
                                                        <span className="text-sm text-foreground">
                                                            {template?.name || `Unknown (${templateId.slice(0, 8)}...)`}
                                                        </span>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const newMappings = { ...eventTemplates };
                                                            delete newMappings[eventType];
                                                            setEventTemplates(newMappings);
                                                        }}
                                                        className="text-red-400 hover:text-red-300 text-sm hover:underline"
                                                    >
                                                        Remove
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}

                                {/* Add new mapping */}
                                <div className="bg-secondary/30 rounded-lg p-3 space-y-3">
                                    <p className="text-xs text-muted-foreground">Add event route:</p>
                                    <div className="grid grid-cols-1 sm:grid-cols-[1fr,1fr,auto] gap-2 items-end">
                                        <div>
                                            <label className="text-xs text-muted-foreground mb-1 block">When event type is...</label>
                                            {knownEventTypes.length > 0 ? (
                                                <select
                                                    value={newEventType}
                                                    onChange={(e) => setNewEventType(e.target.value)}
                                                    className="w-full bg-input border border-border rounded-lg px-3 py-2 text-muted-foreground"
                                                >
                                                    <option value="">Select event type</option>
                                                    {knownEventTypes
                                                        .filter(et => !eventTemplates[et])
                                                        .map((eventType) => (
                                                            <option key={eventType} value={eventType}>
                                                                {eventType}
                                                            </option>
                                                        ))}
                                                </select>
                                            ) : (
                                                <Input
                                                    placeholder="e.g. POST_CREATE"
                                                    value={newEventType}
                                                    onChange={(e) => setNewEventType(e.target.value)}
                                                    className="bg-input border border-border"
                                                />
                                            )}
                                        </div>
                                        <div>
                                            <label className="text-xs text-muted-foreground mb-1 block">Use this template...</label>
                                            <select
                                                value={newEventTemplateId}
                                                onChange={(e) => setNewEventTemplateId(e.target.value)}
                                                className="w-full bg-input border border-border rounded-lg px-3 py-2 text-muted-foreground"
                                            >
                                                <option value="">Select template</option>
                                                {templates.map((template) => (
                                                    <option key={template.id} value={template.id}>
                                                        {template.name}
                                                        {template.eventType ? ` (${template.eventType})` : ''}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => {
                                                if (newEventType && newEventTemplateId) {
                                                    setEventTemplates({ ...eventTemplates, [newEventType]: newEventTemplateId });
                                                    setNewEventType('');
                                                    setNewEventTemplateId('');
                                                }
                                            }}
                                            disabled={!newEventType || !newEventTemplateId}
                                            className="border-primary/50 text-primary"
                                        >
                                            Add
                                        </Button>
                                    </div>
                                </div>
                            </div>

                            {/* Ignored Events */}
                            <div className="space-y-3 pt-4 border-t border-border">
                                <Label>Ignored Events</Label>
                                <p className="text-xs text-muted-foreground">
                                    Events in this list will be silently ignored (not logged, not forwarded)
                                </p>

                                {ignoredEvents.length > 0 && (
                                    <div className="flex flex-wrap gap-2">
                                        {ignoredEvents.map((event) => (
                                            <span key={event} className="inline-flex items-center gap-1 bg-secondary rounded-full px-3 py-1 text-sm text-muted-foreground">
                                                {event}
                                                <button
                                                    type="button"
                                                    onClick={() => setIgnoredEvents(ignoredEvents.filter(e => e !== event))}
                                                    className="text-muted-foreground hover:text-destructive"
                                                >
                                                    ✕
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                )}

                                <div className="flex gap-2">
                                    <Input
                                        placeholder="Event type to ignore"
                                        value={newIgnoredEvent}
                                        onChange={(e) => setNewIgnoredEvent(e.target.value)}
                                        className="bg-input border border-border"
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                            if (newIgnoredEvent && !ignoredEvents.includes(newIgnoredEvent)) {
                                                setIgnoredEvents([...ignoredEvents, newIgnoredEvent]);
                                                setNewIgnoredEvent('');
                                            }
                                        }}
                                        className="border-border"
                                    >
                                        Add
                                    </Button>
                                </div>
                            </div>

                            <div className="flex items-center gap-4 pt-4">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <Checkbox
                                        checked={isActive}
                                        onCheckedChange={(checked) => setIsActive(checked === true)}
                                    />
                                    <span className="text-muted-foreground">Endpoint Active</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <Checkbox
                                        checked={captureMode}
                                        onCheckedChange={(checked) => setCaptureMode(checked === true)}
                                    />
                                    <span className="text-muted-foreground flex items-center gap-1.5">
                                        <Camera className="w-4 h-4" />
                                        Capture Mode
                                    </span>
                                </label>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="template" className="space-y-4">
                    {/* Captured Payload Notice */}
                    {endpoint.capturedPayload && captureMode && (
                        <Card className="border-yellow-500/50 bg-yellow-500/10">
                            <CardContent className="py-4">
                                <p className="text-yellow-400 font-medium flex items-center gap-2">
                                    <Camera className="w-5 h-5" />
                                    Payload captured! Configure your embed template below, then save to start forwarding.
                                </p>
                            </CardContent>
                        </Card>
                    )}

                    <div className="grid lg:grid-cols-2 gap-6">
                        {/* Left Panel: JSON Tree Viewer */}
                        <Card className="border-border bg-card/30">
                            <CardHeader>
                                <CardTitle className="text-foreground text-lg">Incoming Payload</CardTitle>
                                <CardDescription>Click a property to copy its variable</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {Object.keys(samplePayload).length > 0 ? (
                                    <JsonTreeViewer
                                        data={samplePayload}
                                        onPropertyClick={handleVariableClick}
                                    />
                                ) : (
                                    <div className="text-center py-8">
                                        <p className="text-muted-foreground">No sample payload</p>
                                        <p className="text-muted-foreground/70 text-sm mt-1">
                                            Paste a JSON sample or wait for capture mode to receive one
                                        </p>
                                        <textarea
                                            className="mt-4 w-full h-32 bg-background border border-border rounded-lg p-3 text-muted-foreground font-mono text-sm"
                                            placeholder='{"example": "payload", "user": {"name": "test"}}'
                                            onChange={(e) => {
                                                try {
                                                    setSamplePayload(JSON.parse(e.target.value));
                                                } catch {
                                                    // ignore
                                                }
                                            }}
                                        />
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Right Panel: Embed Builder & Preview */}
                        <div className="space-y-4">
                            <Card className="border-border bg-card/30">
                                <CardHeader>
                                    <CardTitle className="text-foreground text-lg">Embed Builder</CardTitle>
                                    <CardDescription>Configure your Discord embed</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <EmbedBuilder
                                        config={embedConfig}
                                        onChange={setEmbedConfig}
                                        onFieldFocus={setFocusedField}
                                    />
                                </CardContent>
                            </Card>

                            <Card className="border-border bg-card/30">
                                <CardHeader>
                                    <CardTitle className="text-foreground text-lg">Preview</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <EmbedPreview config={embedConfig} data={samplePayload} />
                                </CardContent>
                            </Card>

                            <Dialog open={isCreateTemplateOpen} onOpenChange={setIsCreateTemplateOpen}>
                                <DialogTrigger asChild>
                                    <Button className="w-full">
                                        完成設定並啟用
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>儲存為新範本</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-4 py-4">
                                        <p className="text-sm text-muted-foreground">
                                            為這個新的範本設定命名，以便將來可以重複使用它。
                                        </p>
                                        <div className="space-y-2">
                                            <Label htmlFor="new-template-name">範本名稱 *</Label>
                                            <Input
                                                id="new-template-name"
                                                placeholder="例如：GitHub 推送更新"
                                                value={newTemplateName}
                                                onChange={(e) => setNewTemplateName(e.target.value)}
                                            />
                                        </div>
                                        <Button onClick={handleCreateTemplate} className="w-full">儲存並啟用端點</Button>
                                    </div>
                                </DialogContent>
                            </Dialog>
                        </div>
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
}

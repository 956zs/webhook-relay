'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { getEndpoints, createEndpoint, deleteEndpoint, getTemplates, type Endpoint, type Template } from '@/lib/api';
import { toast } from 'sonner';
import Link from 'next/link';
import { Plus, Camera, Pencil, Trash2, CheckCircle, XCircle, Database, Copy, Link2 as LinkIcon } from 'lucide-react';

export default function EndpointsPage() {
    const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
    const [templates, setTemplates] = useState<Template[]>([]);
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [newEndpoint, setNewEndpoint] = useState({
        name: '',
        slug: '',
        discordWebhookUrl: '',
        captureMode: true,
    });

    useEffect(() => {
        loadData();
    }, []);

    async function loadData() {
        const [endpointsRes, templatesRes] = await Promise.all([
            getEndpoints(),
            getTemplates(),
        ]);
        if (endpointsRes.success && endpointsRes.data) {
            setEndpoints(endpointsRes.data);
        }
        if (templatesRes.success && templatesRes.data) {
            setTemplates(templatesRes.data);
        }
    }

    async function handleCreate() {
        if (!newEndpoint.name || !newEndpoint.discordWebhookUrl) {
            toast.error('Please fill in required fields');
            return;
        }

        const res = await createEndpoint(newEndpoint);
        if (res.success) {
            toast.success('Endpoint created!');
            setIsCreateOpen(false);
            setNewEndpoint({ name: '', slug: '', discordWebhookUrl: '', captureMode: true });
            loadData();
        } else {
            toast.error('建立失敗', {
                description: res.error || '請檢查您的輸入，特別是 Discord Webhook URL 是否有效。',
            });
        }
    }

    async function handleDelete(id: string) {
        const res = await deleteEndpoint(id);
        if (res.success) {
            toast.success('端點已刪除');
            loadData();
        } else {
            toast.error(res.error || 'Failed to delete');
        }
    }

    // Use current origin for webhook URLs (works with any reverse proxy/tunnel)
    const apiBase = typeof window !== 'undefined' ? window.location.origin : '';

    function copyToClipboard(text: string) {
        navigator.clipboard.writeText(text);
        toast.success('Copied to clipboard!');
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Endpoints</h1>
                    <p className="text-muted-foreground mt-1 text-sm">Manage your webhook endpoints</p>
                </div>

                <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                    <DialogTrigger asChild>
                        <Button size="sm" className="gap-2">
                            <Plus className="w-4 h-4" />
                            <span className="hidden sm:inline">Create Endpoint</span>
                            <span className="sm:hidden">Create</span>
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-card border-border">
                        <DialogHeader>
                            <DialogTitle className="text-foreground">Create New Endpoint</DialogTitle>
                            <DialogDescription className="text-muted-foreground">
                                Create a new webhook endpoint to receive and transform webhooks.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 mt-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Name *</Label>
                                <Input
                                    id="name"
                                    placeholder="e.g., GitHub Push Events"
                                    value={newEndpoint.name}
                                    onChange={(e) => setNewEndpoint({ ...newEndpoint, name: e.target.value })}
                                    className="bg-input border-border"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="slug">Slug (optional)</Label>
                                <Input
                                    id="slug"
                                    placeholder="e.g., github-push (auto-generated if empty)"
                                    value={newEndpoint.slug}
                                    onChange={(e) => setNewEndpoint({ ...newEndpoint, slug: e.target.value })}
                                    className="bg-input border-border"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="discordWebhookUrl">Discord Webhook URL *</Label>
                                <Input
                                    id="discordWebhookUrl"
                                    placeholder="https://discord.com/api/webhooks/..."
                                    value={newEndpoint.discordWebhookUrl}
                                    onChange={(e) => setNewEndpoint({ ...newEndpoint, discordWebhookUrl: e.target.value })}
                                    className="bg-input border-border"
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id="captureMode"
                                    checked={newEndpoint.captureMode}
                                    onCheckedChange={(checked) => setNewEndpoint({ ...newEndpoint, captureMode: checked === true })}
                                />
                                <Label htmlFor="captureMode" className="text-sm text-muted-foreground flex items-center gap-2 cursor-pointer">
                                    <Camera className="w-4 h-4" />
                                    Capture Mode (wait for first payload before configuring template)
                                </Label>
                            </div>
                            <div className="flex justify-end gap-2 pt-4">
                                <Button variant="ghost" onClick={() => setIsCreateOpen(false)}>
                                    Cancel
                                </Button>
                                <Button onClick={handleCreate}>
                                    Create Endpoint
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>

            {/* Endpoints List */}
            <div className="grid gap-4">
                {endpoints.length === 0 ? (
                    <Card className="border-border bg-card/30">
                        <CardContent className="py-12 text-center flex flex-col items-center">
                            <div className="w-16 h-16 rounded-full bg-secondary/50 flex items-center justify-center mb-4">
                                <LinkIcon className="w-8 h-8 text-primary" />
                            </div>
                            <h3 className="text-xl font-semibold text-foreground">建立您的第一個端點</h3>
                            <p className="text-muted-foreground mt-2 max-w-sm">
                                端點是用來接收來自其他服務 (如 GitHub) 的 Webhook 的唯一 URL。
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    endpoints.map((endpoint) => (
                        <Card key={endpoint.id} className="border-border bg-card/30 hover:bg-card/50 transition-colors">
                            <CardContent className="p-4 sm:p-6">
                                <div className="space-y-3">
                                    {/* Header with name and badges */}
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="text-base sm:text-lg font-semibold text-foreground">{endpoint.name}</h3>
                                        {endpoint.isActive ? (
                                            <Badge className="bg-green-500/20 text-green-400 border-green-500/30 gap-1 text-xs">
                                                <CheckCircle className="w-3 h-3" />
                                                Active
                                            </Badge>
                                        ) : (
                                            <Badge className="bg-muted/20 text-muted-foreground border-muted/30 gap-1 text-xs">
                                                <XCircle className="w-3 h-3" />
                                                Inactive
                                            </Badge>
                                        )}
                                        {endpoint.captureMode && (
                                            <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30 gap-1 text-xs">
                                                <Camera className="w-3 h-3" />
                                                <span className="hidden sm:inline">Capture Mode</span>
                                                <span className="sm:hidden">Capture</span>
                                            </Badge>
                                        )}
                                        {endpoint.capturedPayload && (
                                            <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 gap-1 text-xs">
                                                <Database className="w-3 h-3" />
                                                <span className="hidden sm:inline">Payload Captured</span>
                                                <span className="sm:hidden">Payload</span>
                                            </Badge>
                                        )}
                                    </div>

                                    {/* URL with copy button */}
                                    <div className="flex items-center gap-2">
                                        <p className="text-muted-foreground text-xs sm:text-sm font-mono truncate flex-1">
                                            {apiBase}/hook/{endpoint.slug}
                                        </p>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-muted-foreground hover:text-foreground h-7 px-2 shrink-0"
                                            onClick={() => copyToClipboard(`${apiBase}/hook/${endpoint.slug}`)}
                                        >
                                            <Copy className="w-3.5 h-3.5" />
                                        </Button>
                                    </div>

                                    {endpoint.templateId && (
                                        <p className="text-muted-foreground/70 text-xs sm:text-sm">
                                            Template: {templates.find((t) => t.id === endpoint.templateId)?.name || endpoint.templateId}
                                        </p>
                                    )}

                                    {/* Action buttons */}
                                    <div className="flex gap-2 pt-2">
                                        <Link href={`/endpoints/${endpoint.id}`}>
                                            <Button variant="outline" size="sm" className="border-border text-muted-foreground hover:text-foreground gap-1.5">
                                                <Pencil className="w-4 h-4" />
                                                <span className="hidden sm:inline">Edit</span>
                                            </Button>
                                        </Link>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-red-400 hover:text-red-300 hover:bg-red-500/20 gap-1.5"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                    <span className="hidden sm:inline">Delete</span>
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>您確定嗎？</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        此操作將永久刪除端點「{endpoint.name}」及其所有關聯的日誌。此操作無法復原。
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>取消</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDelete(endpoint.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">刪除</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
}

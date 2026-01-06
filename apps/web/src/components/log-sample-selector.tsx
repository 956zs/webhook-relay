'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { getEndpoints, getLogs, type Endpoint, type Log } from '@/lib/api';
import { Database, ChevronRight, FileJson } from 'lucide-react';

interface LogSampleSelectorProps {
    onSelect: (payload: Record<string, unknown>, eventType?: string) => void;
}

export function LogSampleSelector({ onSelect }: LogSampleSelectorProps) {
    const [open, setOpen] = useState(false);
    const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
    const [selectedEndpointId, setSelectedEndpointId] = useState<string>('');
    const [logs, setLogs] = useState<Log[]>([]);
    const [groupedLogs, setGroupedLogs] = useState<Record<string, Log[]>>({});
    const [isLoadingLogs, setIsLoadingLogs] = useState(false);

    useEffect(() => {
        if (open) {
            loadEndpoints();
        }
    }, [open]);

    useEffect(() => {
        if (selectedEndpointId) {
            loadLogs(selectedEndpointId);
        }
    }, [selectedEndpointId]);

    async function loadEndpoints() {
        const res = await getEndpoints();
        if (res.success && res.data) {
            setEndpoints(res.data);
        }
    }

    function getEventTypeFromHeaders(headersJson: string | undefined): string | undefined {
        if (!headersJson) return undefined;
        try {
            const headers = JSON.parse(headersJson);
            return headers['x-webhook-event']
                || headers['X-Webhook-Event']
                || headers['x-github-event']
                || headers['X-GitHub-Event']
                || headers['x-gitlab-event']
                || headers['X-Gitlab-Event']
                || undefined;
        } catch {
            return undefined;
        }
    }

    async function loadLogs(endpointId: string) {
        setIsLoadingLogs(true);
        const res = await getLogs({ endpointId, limit: 100 });
        if (res.success && res.data) {
            setLogs(res.data);
            // Group by event type (from headers)
            const grouped: Record<string, Log[]> = {};
            res.data.forEach((log) => {
                const eventType = getEventTypeFromHeaders(log.requestHeaders ?? undefined) || 'No Event Type';
                if (!grouped[eventType]) {
                    grouped[eventType] = [];
                }
                grouped[eventType].push(log);
            });
            setGroupedLogs(grouped);
        }
        setIsLoadingLogs(false);
    }

    function handleSelectLog(log: Log, eventType: string) {
        try {
            const payload = JSON.parse(log.requestBody);
            // Pass eventType only if it's not "No Event Type"
            const finalEventType = eventType === 'No Event Type' ? undefined : eventType;
            onSelect(payload, finalEventType);
            setOpen(false);
        } catch {
            // ignore parse errors
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" className="gap-2 border-border">
                    <Database className="w-4 h-4" />
                    Load from Logs
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
                <DialogHeader>
                    <DialogTitle>Load Sample from Logs</DialogTitle>
                    <DialogDescription>
                        Select an endpoint and choose a logged request to use as your sample payload
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
                    {/* Endpoint Selector */}
                    <div className="space-y-2">
                        <label className="text-sm text-muted-foreground">Select Endpoint</label>
                        <Select value={selectedEndpointId} onValueChange={setSelectedEndpointId}>
                            <SelectTrigger className="bg-input border-border">
                                <SelectValue placeholder="Choose an endpoint..." />
                            </SelectTrigger>
                            <SelectContent>
                                {endpoints.length === 0 ? (
                                    <div className="py-6 text-center text-muted-foreground">
                                        <p className="text-sm">No endpoints yet</p>
                                        <p className="text-xs text-muted-foreground/70 mt-1">Create an endpoint first</p>
                                    </div>
                                ) : (
                                    endpoints.map((ep) => (
                                        <SelectItem key={ep.id} value={ep.id}>
                                            {ep.name}
                                        </SelectItem>
                                    ))
                                )}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Empty State when no endpoint selected */}
                    {!selectedEndpointId && (
                        <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
                            <div className="w-16 h-16 rounded-full bg-secondary/50 flex items-center justify-center mb-4">
                                <Database className="w-8 h-8 text-muted-foreground" />
                            </div>
                            <p className="text-muted-foreground font-medium">Select an endpoint</p>
                            <p className="text-muted-foreground/70 text-sm mt-1">
                                Choose an endpoint above to view logged requests
                            </p>
                        </div>
                    )}

                    {/* Grouped Logs */}
                    {selectedEndpointId && (
                        <div className="flex-1 overflow-auto space-y-3">
                            {isLoadingLogs ? (
                                <div className="text-center py-8 text-muted-foreground">Loading logs...</div>
                            ) : Object.keys(groupedLogs).length === 0 || logs.length === 0 ? (
                                <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
                                    <div className="w-16 h-16 rounded-full bg-secondary/50 flex items-center justify-center mb-4">
                                        <FileJson className="w-8 h-8 text-muted-foreground" />
                                    </div>
                                    <p className="text-muted-foreground font-medium">No logs found</p>
                                    <p className="text-muted-foreground/70 text-sm mt-1">
                                        This endpoint hasn't received any webhooks yet
                                    </p>
                                </div>
                            ) : (
                                Object.entries(groupedLogs).map(([eventType, eventLogs]) => (
                                    eventLogs.length > 0 && (
                                        <div key={eventType} className="space-y-2">
                                            <div className="flex items-center gap-2">
                                                <Badge variant="outline" className="text-primary border-primary/50">
                                                    {eventType}
                                                </Badge>
                                                <span className="text-muted-foreground text-xs">
                                                    {eventLogs.length} {eventLogs.length === 1 ? 'log' : 'logs'}
                                                </span>
                                            </div>
                                            <div className="space-y-1.5 pl-2">
                                                {eventLogs.slice(0, 5).map((log) => (
                                                    <button
                                                        key={log.id}
                                                        onClick={() => handleSelectLog(log, eventType)}
                                                        className="w-full flex items-center gap-3 p-2.5 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors text-left border border-border/50"
                                                    >
                                                        <FileJson className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-sm text-foreground truncate font-mono">
                                                                {log.requestBody.slice(0, 60)}...
                                                            </p>
                                                            <p className="text-xs text-muted-foreground">
                                                                {new Date(log.createdAt).toLocaleString()}
                                                            </p>
                                                        </div>
                                                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                                                    </button>
                                                ))}
                                                {eventLogs.length > 5 && (
                                                    <p className="text-xs text-muted-foreground pl-2">
                                                        +{eventLogs.length - 5} more logs
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    )
                                ))
                            )}
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}

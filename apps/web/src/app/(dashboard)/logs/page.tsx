'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getLogs, retryLog, deleteLog, clearLogs, getEndpoints, type Log, type Endpoint } from '@/lib/api';
import { toast } from 'sonner';
import { Trash2, RefreshCw, Check, X, Clock, Camera, ChevronDown, ChevronRight } from 'lucide-react';

export default function LogsPage() {
    const [logs, setLogs] = useState<Log[]>([]);
    const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [filter, setFilter] = useState({ status: '', endpointId: '' });
    const [expandedLog, setExpandedLog] = useState<string | null>(null);

    useEffect(() => {
        loadEndpoints();
    }, []);

    useEffect(() => {
        loadLogs();
    }, [page, filter]);

    async function loadEndpoints() {
        const res = await getEndpoints();
        if (res.success && res.data) {
            setEndpoints(res.data);
        }
    }

    async function loadLogs() {
        const res = await getLogs({
            page,
            limit: 20,
            status: filter.status || undefined,
            endpointId: filter.endpointId || undefined,
        });
        if (res.success && res.data) {
            setLogs(res.data);
            if (res.pagination) {
                setTotalPages(res.pagination.totalPages);
            }
        }
    }

    async function handleRetry(id: string) {
        const res = await retryLog(id);
        if (res.success) {
            toast.success('Webhook resent!');
            loadLogs();
        } else {
            toast.error(res.error || 'Failed to retry');
        }
    }

    async function handleDelete(id: string) {
        const res = await deleteLog(id);
        if (res.success) {
            toast.success('Log deleted');
            loadLogs();
        } else {
            toast.error(res.error || 'Failed to delete');
        }
    }

    async function handleClearAll() {
        if (!confirm('Are you sure you want to clear all logs?')) return;

        const res = await clearLogs(filter);
        if (res.success) {
            toast.success('Logs cleared');
            loadLogs();
        } else {
            toast.error(res.error || 'Failed to clear logs');
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Logs</h1>
                    <p className="text-muted-foreground mt-1 text-sm">Webhook request history</p>
                </div>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={handleClearAll}
                    className="border-red-500/50 text-red-400 hover:text-red-300 hover:bg-red-500/20 gap-2"
                >
                    <Trash2 className="w-4 h-4" />
                    <span className="hidden sm:inline">Clear All</span>
                    <span className="sm:hidden">Clear</span>
                </Button>
            </div>

            {/* Filters */}
            <Card className="border-border bg-card/30">
                <CardContent className="p-3 sm:p-4">
                    <div className="flex flex-col sm:flex-row gap-3">
                        <select
                            value={filter.status}
                            onChange={(e) => setFilter({ ...filter, status: e.target.value })}
                            className="bg-input border border-border rounded-lg px-3 py-2 text-sm text-muted-foreground w-full sm:w-auto"
                        >
                            <option value="">All Statuses</option>
                            <option value="success">Success</option>
                            <option value="failed">Failed</option>
                            <option value="captured">Captured</option>
                        </select>
                        <select
                            value={filter.endpointId}
                            onChange={(e) => setFilter({ ...filter, endpointId: e.target.value })}
                            className="bg-input border border-border rounded-lg px-3 py-2 text-sm text-muted-foreground w-full sm:w-auto"
                        >
                            <option value="">All Endpoints</option>
                            {endpoints.map((ep) => (
                                <option key={ep.id} value={ep.id}>
                                    {ep.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </CardContent>
            </Card>

            {/* Logs Table */}
            <Card className="border-border bg-card/30">
                <CardContent className="p-0 overflow-x-auto">
                    {logs.length === 0 ? (
                        <div className="py-12 text-center text-muted-foreground">No logs found</div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow className="border-border hover:bg-transparent">
                                    <TableHead className="text-muted-foreground w-8"></TableHead>
                                    <TableHead className="text-muted-foreground">Status</TableHead>
                                    <TableHead className="text-muted-foreground">Endpoint</TableHead>
                                    <TableHead className="text-muted-foreground">Time</TableHead>
                                    <TableHead className="text-muted-foreground">Response</TableHead>
                                    <TableHead className="text-muted-foreground"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {logs.map((log) => (
                                    <>
                                        <TableRow
                                            key={log.id}
                                            className="border-border cursor-pointer hover:bg-secondary/50"
                                            onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                                        >
                                            <TableCell>
                                                {expandedLog === log.id ? (
                                                    <ChevronDown className="w-4 h-4 text-muted-foreground" />
                                                ) : (
                                                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <StatusBadge status={log.status} />
                                            </TableCell>
                                            <TableCell className="text-foreground">
                                                {endpoints.find((e) => e.id === log.endpointId)?.name || 'Unknown'}
                                            </TableCell>
                                            <TableCell className="text-muted-foreground text-sm">
                                                {new Date(log.createdAt).toLocaleString()}
                                            </TableCell>
                                            <TableCell className="text-muted-foreground text-sm">
                                                {log.responseStatus || '-'}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                                                    {log.status === 'failed' && (
                                                        <Button variant="ghost" size="sm" onClick={() => handleRetry(log.id)} className="gap-1">
                                                            <RefreshCw className="w-4 h-4" />
                                                            Retry
                                                        </Button>
                                                    )}
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="text-red-400 gap-1"
                                                        onClick={() => handleDelete(log.id)}
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                        {expandedLog === log.id && (
                                            <TableRow className="border-border bg-background/50">
                                                <TableCell colSpan={6}>
                                                    <div className="space-y-4 p-4">
                                                        {log.requestHeaders && (
                                                            <div>
                                                                <span className="text-muted-foreground text-sm">Request Headers:</span>
                                                                <pre className="mt-1 p-3 bg-background rounded-lg text-xs text-foreground overflow-auto max-h-40">
                                                                    {JSON.stringify(JSON.parse(log.requestHeaders), null, 2)}
                                                                </pre>
                                                            </div>
                                                        )}
                                                        <div>
                                                            <span className="text-muted-foreground text-sm">Request Body:</span>
                                                            <pre className="mt-1 p-3 bg-background rounded-lg text-xs text-foreground overflow-auto max-h-40">
                                                                {JSON.stringify(JSON.parse(log.requestBody), null, 2)}
                                                            </pre>
                                                        </div>
                                                        {log.transformedPayload && (
                                                            <div>
                                                                <span className="text-muted-foreground text-sm">Transformed Payload:</span>
                                                                <pre className="mt-1 p-3 bg-background rounded-lg text-xs text-foreground overflow-auto max-h-40">
                                                                    {JSON.stringify(JSON.parse(log.transformedPayload), null, 2)}
                                                                </pre>
                                                            </div>
                                                        )}
                                                        {log.errorMessage && (
                                                            <div>
                                                                <span className="text-muted-foreground text-sm">Error:</span>
                                                                <pre className="mt-1 p-3 bg-red-950/50 rounded-lg text-xs text-red-300 overflow-auto">
                                                                    {log.errorMessage}
                                                                </pre>
                                                            </div>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex justify-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={page <= 1}
                        onClick={() => setPage(page - 1)}
                    >
                        Previous
                    </Button>
                    <span className="px-4 py-2 text-muted-foreground">
                        Page {page} of {totalPages}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={page >= totalPages}
                        onClick={() => setPage(page + 1)}
                    >
                        Next
                    </Button>
                </div>
            )}
        </div>
    );
}

function StatusBadge({ status }: { status: string }) {
    const variants: Record<string, { icon: React.ComponentType<{ className?: string }>; className: string; label: string }> = {
        success: { icon: Check, className: 'bg-green-500/20 text-green-400 border-green-500/30', label: 'Success' },
        failed: { icon: X, className: 'bg-red-500/20 text-red-400 border-red-500/30', label: 'Failed' },
        pending: { icon: Clock, className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30', label: 'Pending' },
        captured: { icon: Camera, className: 'bg-blue-500/20 text-blue-400 border-blue-500/30', label: 'Captured' },
    };

    const variant = variants[status] || variants.pending;
    const Icon = variant.icon;

    return (
        <Badge className={`${variant.className} gap-1`}>
            <Icon className="w-3 h-3" />
            {variant.label}
        </Badge>
    );
}

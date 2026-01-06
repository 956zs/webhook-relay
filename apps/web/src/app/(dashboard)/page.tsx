'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getEndpoints, getLogs, type Endpoint, type Log } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import {
    Link2,
    CheckCircle,
    Camera,
    Send,
    AlertCircle,
    Clock,
    Check,
    X,
} from 'lucide-react';

export default function DashboardPage() {
    const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
    const [recentLogs, setRecentLogs] = useState<Log[]>([]);
    const [stats, setStats] = useState({
        total: 0,
        active: 0,
        captureMode: 0,
        success: 0,
        failed: 0,
    });

    useEffect(() => {
        loadData();
    }, []);

    async function loadData() {
        const [endpointsRes, logsRes] = await Promise.all([
            getEndpoints(),
            getLogs({ limit: 10 }),
        ]);

        if (endpointsRes.success && endpointsRes.data) {
            setEndpoints(endpointsRes.data);
            setStats((prev) => ({
                ...prev,
                total: endpointsRes.data!.length,
                active: endpointsRes.data!.filter((e) => e.isActive).length,
                captureMode: endpointsRes.data!.filter((e) => e.captureMode).length,
            }));
        }

        if (logsRes.success && logsRes.data) {
            setRecentLogs(logsRes.data);
            const successCount = logsRes.data.filter((l) => l.status === 'success').length;
            const failedCount = logsRes.data.filter((l) => l.status === 'failed').length;
            setStats((prev) => ({
                ...prev,
                success: successCount,
                failed: failedCount,
            }));
        }
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Dashboard</h1>
                <p className="text-muted-foreground mt-1 text-sm">Overview of your webhook relay</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <StatCard title="Total Endpoints" value={stats.total} icon={Link2} />
                <StatCard title="Active" value={stats.active} icon={CheckCircle} color="green" />
                <StatCard title="Capture Mode" value={stats.captureMode} icon={Camera} color="yellow" />
                <StatCard title="Recent Success" value={stats.success} icon={Send} color="blue" />
            </div>

            {/* Capture Mode Alert */}
            {stats.captureMode > 0 && (
                <Card className="border-yellow-500/50 bg-yellow-500/10">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-lg text-yellow-400 flex items-center gap-2">
                            <Camera className="w-5 h-5" />
                            {stats.captureMode} endpoint(s) waiting for configuration
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground text-sm">
                            These endpoints are in capture mode and have received payloads. Configure them to start forwarding to Discord.
                        </p>
                        <div className="mt-3 space-y-2">
                            {endpoints
                                .filter((e) => e.captureMode && e.capturedPayload)
                                .map((endpoint) => (
                                    <Link
                                        key={endpoint.id}
                                        href={`/endpoints/${endpoint.id}`}
                                        className="block p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="font-medium text-foreground">{endpoint.name}</span>
                                            <Badge variant="outline" className="border-yellow-500/50 text-yellow-400">
                                                Configure Template
                                            </Badge>
                                        </div>
                                    </Link>
                                ))}
                        </div>
                    </CardContent>
                </Card>
            )
            }

            {/* Recent Logs */}
            <Card className="border-border bg-card">
                <CardHeader>
                    <CardTitle className="text-foreground">Recent Activity</CardTitle>
                    <CardDescription>Last 10 webhook requests</CardDescription>
                </CardHeader>
                <CardContent>
                    {recentLogs.length === 0 ? (
                        <p className="text-muted-foreground text-center py-8">No activity yet</p>
                    ) : (
                        <div className="space-y-2">
                            {recentLogs.map((log) => (
                                <div
                                    key={log.id}
                                    className="flex items-center justify-between p-3 rounded-lg bg-secondary/50"
                                >
                                    <div className="flex items-center gap-3">
                                        <StatusIcon status={log.status} />
                                        <span className="text-muted-foreground font-mono text-sm">
                                            {endpoints.find((e) => e.id === log.endpointId)?.name || 'Unknown'}
                                        </span>
                                    </div>
                                    <span className="text-muted-foreground text-sm">
                                        {new Date(log.createdAt).toLocaleString()}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div >
    );
}

function StatCard({
    title,
    value,
    icon: Icon,
    color = 'primary',
}: {
    title: string;
    value: number;
    icon: React.ComponentType<{ className?: string }>;
    color?: 'primary' | 'green' | 'yellow' | 'blue';
}) {
    const colorClasses = {
        primary: 'bg-primary/10 border-primary/30 text-primary',
        green: 'bg-green-500/10 border-green-500/30 text-green-400',
        yellow: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
        blue: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
    };

    return (
        <Card className={`${colorClasses[color].split(' ').slice(0, 2).join(' ')} border`}>
            <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-muted-foreground text-xs sm:text-sm">{title}</p>
                        <p className="text-2xl sm:text-3xl font-bold text-foreground mt-1">{value}</p>
                    </div>
                    <Icon className={`w-6 h-6 sm:w-8 sm:h-8 ${colorClasses[color].split(' ').pop()}`} />
                </div>
            </CardContent>
        </Card>
    );
}

function StatusIcon({ status }: { status: string }) {
    const icons: Record<string, { icon: React.ComponentType<{ className?: string }>; className: string }> = {
        success: { icon: Check, className: 'w-5 h-5 text-green-400' },
        failed: { icon: X, className: 'w-5 h-5 text-red-400' },
        pending: { icon: Clock, className: 'w-5 h-5 text-yellow-400' },
        captured: { icon: Camera, className: 'w-5 h-5 text-blue-400' },
    };

    const { icon: Icon, className } = icons[status] || icons.pending;

    return <Icon className={className} />;
}

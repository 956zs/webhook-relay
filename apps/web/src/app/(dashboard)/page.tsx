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
                <h1 className="text-2xl sm:text-3xl font-bold text-white">Dashboard</h1>
                <p className="text-slate-400 mt-1 text-sm">Overview of your webhook relay</p>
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
                        <p className="text-slate-300 text-sm">
                            These endpoints are in capture mode and have received payloads. Configure them to start forwarding to Discord.
                        </p>
                        <div className="mt-3 space-y-2">
                            {endpoints
                                .filter((e) => e.captureMode && e.capturedPayload)
                                .map((endpoint) => (
                                    <Link
                                        key={endpoint.id}
                                        href={`/endpoints/${endpoint.id}`}
                                        className="block p-3 rounded-lg bg-slate-800/50 hover:bg-slate-700/50 transition-colors"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="font-medium text-white">{endpoint.name}</span>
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
            <Card className="border-slate-700/50 bg-slate-800/30">
                <CardHeader>
                    <CardTitle className="text-white">Recent Activity</CardTitle>
                    <CardDescription>Last 10 webhook requests</CardDescription>
                </CardHeader>
                <CardContent>
                    {recentLogs.length === 0 ? (
                        <p className="text-slate-400 text-center py-8">No activity yet</p>
                    ) : (
                        <div className="space-y-2">
                            {recentLogs.map((log) => (
                                <div
                                    key={log.id}
                                    className="flex items-center justify-between p-3 rounded-lg bg-slate-900/50"
                                >
                                    <div className="flex items-center gap-3">
                                        <StatusIcon status={log.status} />
                                        <span className="text-slate-300 font-mono text-sm">
                                            {endpoints.find((e) => e.id === log.endpointId)?.name || 'Unknown'}
                                        </span>
                                    </div>
                                    <span className="text-slate-500 text-sm">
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
    color = 'purple',
}: {
    title: string;
    value: number;
    icon: React.ComponentType<{ className?: string }>;
    color?: 'purple' | 'green' | 'yellow' | 'blue';
}) {
    const colorClasses = {
        purple: 'from-purple-500/20 to-pink-500/20 border-purple-500/30 text-purple-400',
        green: 'from-green-500/20 to-emerald-500/20 border-green-500/30 text-green-400',
        yellow: 'from-yellow-500/20 to-orange-500/20 border-yellow-500/30 text-yellow-400',
        blue: 'from-blue-500/20 to-cyan-500/20 border-blue-500/30 text-blue-400',
    };

    return (
        <Card className={`bg-gradient-to-br ${colorClasses[color].split(' ').slice(0, 3).join(' ')} border`}>
            <CardContent className="p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-slate-400 text-sm">{title}</p>
                        <p className="text-3xl font-bold text-white mt-1">{value}</p>
                    </div>
                    <Icon className={`w-8 h-8 ${colorClasses[color].split(' ').pop()}`} />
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

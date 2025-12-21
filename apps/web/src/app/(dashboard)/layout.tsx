'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
    LayoutDashboard,
    Link2,
    FileCode,
    ScrollText,
    Settings,
    LogOut,
    Loader2,
} from 'lucide-react';

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { isAuthenticated, isLoading, logout } = useAuth();
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        if (!isLoading && !isAuthenticated) {
            router.push('/login');
        }
    }, [isAuthenticated, isLoading, router]);

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-900">
                <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
            </div>
        );
    }

    if (!isAuthenticated) {
        return null;
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
            {/* Sidebar */}
            <aside className="fixed left-0 top-0 h-full w-64 bg-slate-900/80 backdrop-blur-xl border-r border-slate-700/50 p-4">
                <div className="mb-8">
                    <h1 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                        Webhook Relay
                    </h1>
                </div>

                <nav className="space-y-1">
                    <NavLink href="/" icon={LayoutDashboard} active={pathname === '/'}>
                        Dashboard
                    </NavLink>
                    <NavLink href="/endpoints" icon={Link2} active={pathname.startsWith('/endpoints')}>
                        Endpoints
                    </NavLink>
                    <NavLink href="/templates" icon={FileCode} active={pathname.startsWith('/templates')}>
                        Templates
                    </NavLink>
                    <NavLink href="/logs" icon={ScrollText} active={pathname === '/logs'}>
                        Logs
                    </NavLink>
                    <NavLink href="/settings" icon={Settings} active={pathname === '/settings'}>
                        Settings
                    </NavLink>
                </nav>

                <div className="absolute bottom-4 left-4 right-4">
                    <Button
                        variant="ghost"
                        className="w-full text-slate-400 hover:text-white hover:bg-slate-800 justify-start gap-3"
                        onClick={logout}
                    >
                        <LogOut className="w-5 h-5" />
                        Logout
                    </Button>
                </div>
            </aside>

            {/* Main content */}
            <main className="ml-64 p-8">
                {children}
            </main>
        </div>
    );
}

function NavLink({
    href,
    icon: Icon,
    active,
    children,
}: {
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    active: boolean;
    children: React.ReactNode;
}) {
    return (
        <Link
            href={href}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors ${active
                    ? 'bg-purple-500/20 text-purple-300'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                }`}
        >
            <Icon className="w-5 h-5" />
            <span>{children}</span>
        </Link>
    );
}

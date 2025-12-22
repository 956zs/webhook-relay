'use client';

import { useEffect, useState } from 'react';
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
    Menu,
    X,
} from 'lucide-react';

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { isAuthenticated, isLoading, logout } = useAuth();
    const router = useRouter();
    const pathname = usePathname();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    useEffect(() => {
        if (!isLoading && !isAuthenticated) {
            router.push('/login');
        }
    }, [isAuthenticated, isLoading, router]);

    // Close sidebar on route change
    useEffect(() => {
        setSidebarOpen(false);
    }, [pathname]);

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

    const navItems = [
        { href: '/', icon: LayoutDashboard, label: 'Dashboard', active: pathname === '/' },
        { href: '/endpoints', icon: Link2, label: 'Endpoints', active: pathname.startsWith('/endpoints') },
        { href: '/templates', icon: FileCode, label: 'Templates', active: pathname.startsWith('/templates') },
        { href: '/logs', icon: ScrollText, label: 'Logs', active: pathname === '/logs' },
        { href: '/settings', icon: Settings, label: 'Settings', active: pathname === '/settings' },
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 overflow-x-hidden">
            {/* Mobile Header */}
            <header className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-slate-900/95 backdrop-blur-xl border-b border-slate-700/50 z-50 flex items-center justify-between px-4">
                <h1 className="text-lg font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                    Webhook Relay
                </h1>
                <Button
                    variant="ghost"
                    size="sm"
                    className="text-slate-300"
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                >
                    {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </Button>
            </header>

            {/* Mobile Sidebar Overlay */}
            {sidebarOpen && (
                <div
                    className="lg:hidden fixed inset-0 bg-black/50 z-40"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside className={`fixed left-0 top-0 h-full w-64 bg-slate-900/95 backdrop-blur-xl border-r border-slate-700/50 p-4 z-50 transform transition-transform duration-200 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
                <div className="mb-8 hidden lg:block">
                    <h1 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                        Webhook Relay
                    </h1>
                </div>

                <div className="lg:hidden h-14" /> {/* Spacer for mobile header */}

                <nav className="space-y-1">
                    {navItems.map((item) => (
                        <NavLink key={item.href} href={item.href} icon={item.icon} active={item.active}>
                            {item.label}
                        </NavLink>
                    ))}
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
            <main className="lg:ml-64 pt-14 lg:pt-6 p-4 lg:p-8 pb-20 lg:pb-8">
                {children}
            </main>

            {/* Mobile Bottom Navigation */}
            <nav className="lg:hidden fixed bottom-0 left-0 right-0 h-16 bg-slate-900/95 backdrop-blur-xl border-t border-slate-700/50 flex items-center justify-around z-40">
                {navItems.slice(0, 5).map((item) => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-colors ${item.active ? 'text-purple-400' : 'text-slate-400'}`}
                    >
                        <item.icon className="w-5 h-5" />
                        <span className="text-xs">{item.label}</span>
                    </Link>
                ))}
            </nav>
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


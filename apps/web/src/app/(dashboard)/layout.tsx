'use client';

import { Suspense, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Loading, Sentence } from '@/components/ui';

export default function SignedInLayout({ children }: { children: React.ReactNode }) {
    const { state, retry } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (state === 'out') router.replace('/login');
    }, [state, router]);

    if (state === 'offline') {
        return (
            <main className="screen">
                <span />
                <Sentence actions={<button type="button" className="pill pill-white" onClick={retry}>再試一次</button>}>連不到伺服器</Sentence>
            </main>
        );
    }

    if (state !== 'in') return <main className="screen"><Loading /></main>;

    return <Suspense fallback={<main className="screen"><Loading /></main>}>{children}</Suspense>;
}

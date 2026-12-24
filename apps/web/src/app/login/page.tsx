'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { reason } from '@/lib/words';

export default function LoginPage() {
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string>();
    const [busy, setBusy] = useState(false);
    const { state, login } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (state === 'in') router.replace('/');
    }, [state, router]);

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        setError(undefined);
        setBusy(true);
        const problem = await login(password);
        setBusy(false);
        if (problem) setError(reason(problem));
    }

    return (
        <main>
            <form className="screen" onSubmit={submit}>
                <h1 className="flex min-h-11 items-center text-base font-medium">Webhook Relay</h1>
                <input
                    type="password"
                    required
                    autoFocus
                    autoComplete="current-password"
                    aria-label="密碼"
                    placeholder="密碼"
                    className="w-full self-center bg-transparent text-huge leading-[1.3] font-semibold placeholder:tracking-[-.03em] outline-none"
                    value={password}
                    onChange={(event) => {
                        setError(undefined);
                        setPassword(event.target.value);
                    }}
                />
                <div className="actions">
                    <button type="submit" className="pill pill-white" disabled={busy}>登入</button>
                    {error && <p role="alert" className="text-red">{error}</p>}
                </div>
            </form>
        </main>
    );
}

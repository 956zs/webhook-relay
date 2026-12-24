'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { checkAuth, login as apiLogin, logout as apiLogout, SIGNED_OUT, UNREACHABLE } from '@/lib/api';

type State = 'loading' | 'in' | 'out' | 'offline';

interface AuthContextType {
    state: State;
    /** Ask the server again who we are. */
    retry: () => void;
    /** The error, or nothing when the password was right. */
    login: (password: string) => Promise<string | undefined>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<State>('loading');
    const router = useRouter();

    const check = useCallback(async () => {
        const res = await checkAuth();
        setState(res.success && res.data?.authenticated ? 'in' : res.error === UNREACHABLE ? 'offline' : 'out');
    }, []);

    useEffect(() => {
        const signedOut = () => setState('out');
        window.addEventListener(SIGNED_OUT, signedOut);
        const start = setTimeout(check);
        return () => {
            clearTimeout(start);
            window.removeEventListener(SIGNED_OUT, signedOut);
        };
    }, [check]);

    const retry = () => {
        setState('loading');
        void check();
    };

    const login = async (password: string) => {
        const res = await apiLogin(password);
        if (!res.success) return res.error ?? 'Invalid password';
        setState('in');
        return undefined;
    };

    const logout = async () => {
        await apiLogout();
        setState('out');
        router.push('/login');
    };

    return <AuthContext.Provider value={{ state, retry, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}

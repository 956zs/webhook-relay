'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { checkAuth, login as apiLogin, logout as apiLogout } from '@/lib/api';
import { useRouter } from 'next/navigation';

interface AuthContextType {
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (password: string) => Promise<boolean>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        checkAuth().then((res) => {
            setIsAuthenticated(res.success && res.data?.authenticated === true);
            setIsLoading(false);
        });
    }, []);

    const login = async (password: string): Promise<boolean> => {
        const res = await apiLogin(password);
        if (res.success) {
            setIsAuthenticated(true);
            return true;
        }
        return false;
    };

    const logout = async () => {
        await apiLogout();
        setIsAuthenticated(false);
        router.push('/login');
    };

    return (
        <AuthContext.Provider value={{ isAuthenticated, isLoading, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}

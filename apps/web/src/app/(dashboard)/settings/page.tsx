'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { changePassword } from '@/lib/api';
import { fetchOpenAIModels, fetchGeminiModels, type ModelInfo } from '@/lib/ai-models';
import { toast } from 'sonner';
import { Server, Link2, Lock, Sparkles, Eye, EyeOff, RefreshCw, Loader2 } from 'lucide-react';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

export default function SettingsPage() {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    // AI Settings
    const [aiProvider, setAiProvider] = useState('openai');
    const [aiApiKey, setAiApiKey] = useState('');
    const [aiBaseUrl, setAiBaseUrl] = useState('');
    const [aiModel, setAiModel] = useState('');
    const [showApiKey, setShowApiKey] = useState(false);
    const [availableModels, setAvailableModels] = useState<ModelInfo[]>([]);
    const [isFetchingModels, setIsFetchingModels] = useState(false);

    // Load AI settings from localStorage
    useEffect(() => {
        const savedProvider = localStorage.getItem('ai_provider');
        const savedApiKey = localStorage.getItem('ai_api_key');
        const savedBaseUrl = localStorage.getItem('ai_base_url');
        const savedModel = localStorage.getItem('ai_model');
        if (savedProvider) setAiProvider(savedProvider);
        if (savedApiKey) setAiApiKey(savedApiKey);
        if (savedBaseUrl) setAiBaseUrl(savedBaseUrl);
        if (savedModel) setAiModel(savedModel);
    }, []);

    // Auto-fetch models when API key or base URL changes
    useEffect(() => {
        if (!aiApiKey) {
            setAvailableModels([]);
            return;
        }

        const timer = setTimeout(() => {
            fetchModelsQuietly();
        }, 500); // Debounce 500ms

        return () => clearTimeout(timer);
    }, [aiApiKey, aiBaseUrl, aiProvider]);

    async function fetchModelsQuietly() {
        if (!aiApiKey) return;
        setIsFetchingModels(true);
        try {
            let models: ModelInfo[] = [];
            if (aiProvider === 'openai') {
                models = await fetchOpenAIModels(aiApiKey, aiBaseUrl || undefined);
            } else if (aiProvider === 'gemini') {
                models = await fetchGeminiModels(aiApiKey, aiBaseUrl || undefined);
            }
            if (models.length > 0) {
                setAvailableModels(models);
            }
        } catch {
            // Silent fail for auto-fetch
        }
        setIsFetchingModels(false);
    }

    function handleSaveAiSettings() {
        localStorage.setItem('ai_provider', aiProvider);
        localStorage.setItem('ai_api_key', aiApiKey);
        localStorage.setItem('ai_base_url', aiBaseUrl);
        localStorage.setItem('ai_model', aiModel);
        toast.success('AI settings saved!');
    }

    async function handleFetchModels() {
        if (!aiApiKey) {
            toast.error('Please enter an API key first');
            return;
        }
        setIsFetchingModels(true);
        try {
            let models: ModelInfo[] = [];
            if (aiProvider === 'openai') {
                models = await fetchOpenAIModels(aiApiKey, aiBaseUrl || undefined);
            } else if (aiProvider === 'gemini') {
                models = await fetchGeminiModels(aiApiKey, aiBaseUrl || undefined);
            }
            if (models.length > 0) {
                setAvailableModels(models);
                toast.success(`Found ${models.length} models`);
            } else {
                toast.error('No models found or failed to fetch');
            }
        } catch {
            toast.error('Failed to fetch models');
        }
        setIsFetchingModels(false);
    }

    async function handleChangePassword(e: React.FormEvent) {
        e.preventDefault();

        if (newPassword !== confirmPassword) {
            toast.error('Passwords do not match');
            return;
        }

        if (newPassword.length < 6) {
            toast.error('Password must be at least 6 characters');
            return;
        }

        setIsLoading(true);
        const res = await changePassword(currentPassword, newPassword);
        setIsLoading(false);

        if (res.success) {
            toast.success('Password changed successfully!');
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } else {
            toast.error(res.error || 'Failed to change password');
        }
    }

    const apiBase = typeof window !== 'undefined' ? window.location.origin : '';

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-white">Settings</h1>
                <p className="text-slate-400 mt-1">Manage your account and preferences</p>
            </div>

            {/* API Info */}
            <Card className="border-slate-700/50 bg-slate-800/30">
                <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                        <Server className="w-5 h-5 text-purple-400" />
                        API Information
                    </CardTitle>
                    <CardDescription>Connection details for your webhook relay</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div>
                        <Label className="text-slate-400">API Base URL</Label>
                        <div className="mt-1 p-3 bg-slate-900 rounded-lg font-mono text-sm text-slate-300 flex items-center gap-2">
                            <Server className="w-4 h-4 text-slate-500" />
                            {apiBase}
                        </div>
                    </div>
                    <div>
                        <Label className="text-slate-400">Webhook Endpoint Format</Label>
                        <div className="mt-1 p-3 bg-slate-900 rounded-lg font-mono text-sm text-slate-300 flex items-center gap-2">
                            <Link2 className="w-4 h-4 text-slate-500" />
                            {apiBase}/hook/{'<slug>'}
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* AI Settings */}
            <Card className="border-slate-700/50 bg-slate-800/30">
                <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-purple-400" />
                        AI Template Generation
                    </CardTitle>
                    <CardDescription>Configure AI to automatically generate Discord embed templates</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 max-w-lg">
                    <div className="space-y-2">
                        <Label>AI Provider</Label>
                        <Select value={aiProvider} onValueChange={setAiProvider}>
                            <SelectTrigger className="bg-slate-800 border-slate-700">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="openai">OpenAI Compatible</SelectItem>
                                <SelectItem value="gemini">Google Gemini</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>API Key</Label>
                        <div className="flex gap-2">
                            <div className="relative flex-1">
                                <Input
                                    type={showApiKey ? 'text' : 'password'}
                                    placeholder={aiProvider === 'openai' ? 'sk-...' : 'AIza...'}
                                    value={aiApiKey}
                                    onChange={(e) => setAiApiKey(e.target.value)}
                                    className="bg-slate-800 border-slate-700 pr-10"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowApiKey(!showApiKey)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300"
                                >
                                    {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Base URL (optional)</Label>
                            <Input
                                placeholder={aiProvider === 'openai' ? 'https://api.openai.com/v1' : 'https://generativelanguage.googleapis.com/v1beta'}
                                value={aiBaseUrl}
                                onChange={(e) => setAiBaseUrl(e.target.value)}
                                className="bg-slate-800 border-slate-700"
                            />
                            <p className="text-xs text-slate-500">
                                Leave empty for default. Use custom URL for proxies or alternative endpoints.
                            </p>
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label>Model</Label>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleFetchModels}
                                    disabled={isFetchingModels || !aiApiKey}
                                    className="text-purple-400 hover:text-purple-300 h-auto py-1 px-2"
                                >
                                    {isFetchingModels ? (
                                        <Loader2 className="w-3 h-3 animate-spin mr-1" />
                                    ) : (
                                        <RefreshCw className="w-3 h-3 mr-1" />
                                    )}
                                    Fetch Models
                                </Button>
                            </div>
                            {availableModels.length > 0 ? (
                                <Select value={aiModel} onValueChange={setAiModel}>
                                    <SelectTrigger className="bg-slate-800 border-slate-700">
                                        <SelectValue placeholder="Select a model..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {availableModels.map((model) => (
                                            <SelectItem key={model.id} value={model.id}>
                                                {model.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            ) : (
                                <Input
                                    placeholder={aiProvider === 'openai' ? 'gpt-4o-mini' : 'gemini-1.5-flash'}
                                    value={aiModel}
                                    onChange={(e) => setAiModel(e.target.value)}
                                    className="bg-slate-800 border-slate-700"
                                />
                            )}
                            <p className="text-xs text-slate-500">
                                {availableModels.length > 0
                                    ? 'Select from fetched models or clear to type manually'
                                    : 'Click "Fetch Models" or type manually. Leave empty for default.'}
                            </p>
                            {availableModels.length > 0 && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => { setAvailableModels([]); setAiModel(''); }}
                                    className="text-slate-400 hover:text-slate-300 h-auto py-1 px-2 text-xs"
                                >
                                    Clear list & type manually
                                </Button>
                            )}
                        </div>
                    </div>
                    <Button
                        onClick={handleSaveAiSettings}
                        className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                    >
                        Save AI Settings
                    </Button>
                </CardContent>
            </Card>

            {/* Change Password */}
            <Card className="border-slate-700/50 bg-slate-800/30">
                <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                        <Lock className="w-5 h-5 text-purple-400" />
                        Change Password
                    </CardTitle>
                    <CardDescription>Update your admin password</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
                        <div className="space-y-2">
                            <Label htmlFor="currentPassword">Current Password</Label>
                            <Input
                                id="currentPassword"
                                type="password"
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                className="bg-slate-800 border-slate-700"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="newPassword">New Password</Label>
                            <Input
                                id="newPassword"
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className="bg-slate-800 border-slate-700"
                                required
                                minLength={6}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="confirmPassword">Confirm New Password</Label>
                            <Input
                                id="confirmPassword"
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="bg-slate-800 border-slate-700"
                                required
                            />
                        </div>
                        <Button
                            type="submit"
                            disabled={isLoading}
                            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                        >
                            {isLoading ? 'Changing...' : 'Change Password'}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}

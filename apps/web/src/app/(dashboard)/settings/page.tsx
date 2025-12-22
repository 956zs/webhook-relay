'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { changePassword } from '@/lib/api';
import { toast } from 'sonner';
import { Server, Link2, Lock } from 'lucide-react';

export default function SettingsPage() {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);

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

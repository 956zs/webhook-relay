'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getTemplates, deleteTemplate, type Template } from '@/lib/api';
import { toast } from 'sonner';
import Link from 'next/link';
import { Plus, Star, Pencil, Trash2 } from 'lucide-react';

export default function TemplatesPage() {
    const [templates, setTemplates] = useState<Template[]>([]);

    useEffect(() => {
        loadData();
    }, []);

    async function loadData() {
        const res = await getTemplates();
        if (res.success && res.data) {
            setTemplates(res.data);
        }
    }

    async function handleDelete(id: string) {
        if (!confirm('Are you sure you want to delete this template?')) return;

        const res = await deleteTemplate(id);
        if (res.success) {
            toast.success('Template deleted');
            loadData();
        } else {
            toast.error(res.error || 'Failed to delete');
        }
    }

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white">Templates</h1>
                    <p className="text-slate-400 mt-1">Reusable embed configurations</p>
                </div>
                <Link href="/templates/new">
                    <Button className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 gap-2">
                        <Plus className="w-4 h-4" />
                        Create Template
                    </Button>
                </Link>
            </div>

            <div className="grid gap-4">
                {templates.length === 0 ? (
                    <Card className="border-slate-700/50 bg-slate-800/30">
                        <CardContent className="py-12 text-center">
                            <p className="text-slate-400">No templates yet. Create your first one!</p>
                        </CardContent>
                    </Card>
                ) : (
                    templates.map((template) => (
                        <Card key={template.id} className="border-slate-700/50 bg-slate-800/30 hover:bg-slate-800/50 transition-colors">
                            <CardContent className="p-6">
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h3 className="text-lg font-semibold text-white">{template.name}</h3>
                                            {template.isBuiltin && (
                                                <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30 gap-1">
                                                    <Star className="w-3 h-3" />
                                                    Built-in
                                                </Badge>
                                            )}
                                            {template.eventType && (
                                                <Badge variant="outline" className="border-blue-500/50 text-blue-400">
                                                    {template.eventType}
                                                </Badge>
                                            )}
                                        </div>
                                        {template.description && (
                                            <p className="text-slate-400 text-sm mt-1">{template.description}</p>
                                        )}
                                        <p className="text-slate-500 text-xs mt-2">
                                            Created: {new Date(template.createdAt).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <div className="flex gap-2">
                                        <Link href={`/templates/${template.id}`}>
                                            <Button variant="outline" size="sm" className="border-slate-600 text-slate-300 hover:text-white gap-1.5">
                                                <Pencil className="w-4 h-4" />
                                                Edit
                                            </Button>
                                        </Link>
                                        {!template.isBuiltin && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="text-red-400 hover:text-red-300 hover:bg-red-500/20 gap-1.5"
                                                onClick={() => handleDelete(template.id)}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                                Delete
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
}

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
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Templates</h1>
                    <p className="text-muted-foreground mt-1 text-sm">Reusable embed configurations</p>
                </div>
                <Link href="/templates/new">
                    <Button size="sm" className="gap-2">
                        <Plus className="w-4 h-4" />
                        <span className="hidden sm:inline">Create Template</span>
                        <span className="sm:hidden">Create</span>
                    </Button>
                </Link>
            </div>

            <div className="grid gap-4">
                {templates.length === 0 ? (
                    <Card className="border-border bg-card/30">
                        <CardContent className="py-12 text-center">
                            <p className="text-muted-foreground">No templates yet. Create your first one!</p>
                        </CardContent>
                    </Card>
                ) : (
                    templates.map((template) => (
                        <Card key={template.id} className="border-border bg-card/30 hover:bg-card/50 transition-colors">
                            <CardContent className="p-4 sm:p-6">
                                <div className="space-y-3">
                                    {/* Name and badges */}
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h3 className="text-base sm:text-lg font-semibold text-foreground">{template.name}</h3>
                                        {template.isBuiltin && (
                                            <Badge className="bg-primary/20 text-primary border-primary/30 gap-1 text-xs">
                                                <Star className="w-3 h-3" />
                                                Built-in
                                            </Badge>
                                        )}
                                        {template.eventType && (
                                            <Badge variant="outline" className="border-blue-500/50 text-blue-400 text-xs">
                                                {template.eventType}
                                            </Badge>
                                        )}
                                    </div>

                                    {template.description && (
                                        <p className="text-muted-foreground text-sm">{template.description}</p>
                                    )}

                                    <p className="text-muted-foreground/70 text-xs">
                                        Created: {new Date(template.createdAt).toLocaleDateString()}
                                    </p>

                                    {/* Action buttons */}
                                    <div className="flex gap-2 pt-1">
                                        <Link href={`/templates/${template.id}`}>
                                            <Button variant="outline" size="sm" className="border-border text-muted-foreground hover:text-foreground gap-1.5">
                                                <Pencil className="w-4 h-4" />
                                                <span className="hidden sm:inline">Edit</span>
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
                                                <span className="hidden sm:inline">Delete</span>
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

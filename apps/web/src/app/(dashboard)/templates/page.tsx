'use client';

import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { getTemplates, type Template } from '@/lib/api';
import { onBlack } from '@/lib/color';
import { readConfig } from '@/lib/embed';
import { reason } from '@/lib/words';
import { Loading, Sentence, Top } from '@/components/ui';

export default function TemplatesPage() {
    const [templates, setTemplates] = useState<Template[] | null>(null);
    const [error, setError] = useState<string>();

    const load = useCallback(async () => {
        const res = await getTemplates();
        if (!res.data) return setError(res.error);
        setError(undefined);
        setTemplates(res.data);
    }, []);

    useEffect(() => {
        const start = setTimeout(load);
        return () => clearTimeout(start);
    }, [load]);

    const create = <Link href="/templates/new" className="pill pill-white">新增範本</Link>;

    return (
        <main className="screen">
            <Top />
            {!templates ? (
                error ? <Sentence actions={<button type="button" className="pill pill-white" onClick={load}>再試一次</button>}>{reason(error)}</Sentence> : <div className="py-14"><Loading /></div>
            ) : templates.length === 0 ? (
                <Sentence actions={create}>還沒有範本</Sentence>
            ) : (
                <>
                    <ul className="self-center py-14">
                        {templates.map((template) => (
                            <li key={template.id} className="flex items-baseline gap-x-8 gap-y-1 py-2 max-[899px]:flex-wrap max-[899px]:py-4" style={{ '--color': onBlack(readConfig(template.embedConfig).color) } as CSSProperties}>
                                <Link href={`/templates/${template.id}`} className="value min-w-0 flex-1 text-title leading-[1.15] font-semibold tracking-[-.035em] break-words hover:underline max-[899px]:basis-full">
                                    {template.name}
                                </Link>
                                {template.description && <span className="min-w-0 max-w-[24em] truncate text-dim">{template.description}</span>}
                                {template.eventType && <span className="font-mono text-dim">{template.eventType}</span>}
                                {template.isBuiltin && <span className="text-dim">內建</span>}
                            </li>
                        ))}
                    </ul>
                    <div className="actions">{create}</div>
                </>
            )}
        </main>
    );
}

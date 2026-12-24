'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { getEndpoints, getLog, getLogs, getTemplates, type Endpoint, type Log, type Template } from '@/lib/api';
import { sampleFor } from '@/lib/received';
import { reason } from '@/lib/words';
import { TemplateEditor } from '@/components/template-editor';
import { Loading, Sentence, Top } from '@/components/ui';

interface Data {
    templates: Template[];
    endpoints: Endpoint[];
    endpoint?: Endpoint;
    template?: Template;
    sample?: Log;
}

/** Collects what the editor needs: the template, the endpoint it is for, and a received request to try it with. */
export function TemplateScreen({ id }: { id?: string }) {
    const search = useSearchParams();
    const endpointId = search.get('endpoint');
    const logId = search.get('log');
    const [data, setData] = useState<Data>();
    const [error, setError] = useState<string>();

    const load = useCallback(async () => {
        const [templates, endpoints, logs, log] = await Promise.all([
            getTemplates(),
            getEndpoints(),
            getLogs({ limit: 50, endpointId: endpointId ?? undefined }),
            logId ? getLog(logId) : undefined,
        ]);
        if (!templates.data || !endpoints.data) return setError(templates.error ?? endpoints.error);
        const template = templates.data.find((candidate) => candidate.id === id);
        if (id && !template) return setError('Template not found');
        const endpoint = endpoints.data.find((candidate) => candidate.id === endpointId);
        const captured: Log | undefined = endpoint?.capturedPayload
            ? { id: '', endpointId: endpoint.id, requestBody: endpoint.capturedPayload, requestHeaders: null, transformedPayload: null, status: 'captured', errorMessage: null, responseStatus: null, createdAt: endpoint.updatedAt }
            : undefined;
        setError(undefined);
        setData({
            templates: templates.data,
            endpoints: endpoints.data,
            endpoint,
            template,
            sample: log?.data ?? sampleFor(template, logs.data ?? [], endpoints.data, templates.data) ?? captured,
        });
    }, [id, endpointId, logId]);

    useEffect(() => {
        const start = setTimeout(load);
        return () => clearTimeout(start);
    }, [load]);

    if (!data) {
        return (
            <main className="screen">
                <Top><Link href="/templates" className="word">所有範本</Link></Top>
                {error ? <Sentence actions={<Link href="/templates" className="pill pill-white">所有範本</Link>}>{reason(error)}</Sentence> : <div className="py-14"><Loading /></div>}
            </main>
        );
    }
    return <TemplateEditor key={id} {...data} />;
}

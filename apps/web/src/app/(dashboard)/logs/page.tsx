'use client';

import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { clearLogs, getEndpoints, getLogs, getTemplates, retryLog, type Endpoint, type Log, type Template } from '@/lib/api';
import { onBlack } from '@/lib/color';
import { headline, received } from '@/lib/received';
import { reason, when } from '@/lib/words';
import { Words } from '@/components/message';
import { Ask, Choice, Loading, Sentence, Top, useNote } from '@/components/ui';

const STATUSES = [
    { value: '', name: '全部' },
    { value: 'success', name: '送到了' },
    { value: 'failed', name: '沒送到' },
    { value: 'captured', name: '只收下' },
];

const PER_PAGE = 20;

interface Data {
    query: string;
    logs: Log[];
    total: number;
    pages: number;
}

export default function LogsPage() {
    const router = useRouter();
    const search = useSearchParams();
    const status = STATUSES.some((option) => option.value === search.get('status')) ? (search.get('status') ?? '') : '';
    const endpointId = search.get('endpoint') ?? '';
    const page = Math.max(1, Math.trunc(Number(search.get('page'))) || 1);
    const query = search.toString();

    const [data, setData] = useState<Data>();
    const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
    const [templates, setTemplates] = useState<Template[]>([]);
    const [error, setError] = useState<string>();
    const [asking, setAsking] = useState(false);
    const [sending, setSending] = useState<string>();
    const { note, done, fail, clear } = useNote();

    const load = useCallback(async () => {
        const [logs, all, known] = await Promise.all([
            getLogs({ page, limit: PER_PAGE, status: status || undefined, endpointId: endpointId || undefined }),
            getEndpoints(),
            getTemplates(),
        ]);
        if (!logs.data) return setError(logs.error);
        setError(undefined);
        setEndpoints(all.data ?? []);
        setTemplates(known.data ?? []);
        setData({ query, logs: logs.data, total: logs.pagination?.total ?? logs.data.length, pages: logs.pagination?.totalPages ?? 1 });
    }, [page, status, endpointId, query]);

    useEffect(() => {
        const start = setTimeout(load);
        return () => clearTimeout(start);
    }, [load]);

    function go(changes: Record<string, string>) {
        const next = new URLSearchParams(search);
        for (const [key, value] of Object.entries({ page: '', ...changes })) {
            if (value) next.set(key, value);
            else next.delete(key);
        }
        clear();
        router.push(next.size > 0 ? `/logs?${next}` : '/logs');
    }

    async function sendAgain(id: string) {
        setSending(id);
        clear();
        const res = await retryLog(id);
        setSending(undefined);
        const keeps = endpoints.find((endpoint) => endpoint.id === data?.logs.find((log) => log.id === id)?.endpointId)?.captureMode;
        if (res.success) done(!res.logId ? '這種事件設成不理會，沒有送出' : keeps ? '收下了，這個端點只收不送' : '送到了');
        else fail(`沒送到：${reason(res.error)}`);
        await load();
    }

    async function removeAll() {
        const res = await clearLogs({ status: status || undefined, endpointId: endpointId || undefined });
        if (!res.success) return fail(`沒有刪除：${reason(res.error)}`);
        go({});
        await load();
    }

    const nameOf = (id: string) => endpoints.find((endpoint) => endpoint.id === id)?.name ?? '';

    return (
        <main className="screen">
            <Top />
            {!data ? (
                error ? <Sentence actions={<button type="button" className="pill pill-white" onClick={load}>再試一次</button>}>{reason(error)}</Sentence> : <div className="py-14"><Loading /></div>
            ) : (
                <>
                    <div className="py-10">
                        <div className="mb-10 flex flex-wrap items-baseline justify-between gap-x-12 gap-y-5">
                            <Choice label="結果" className="text-second leading-tight max-[899px]:text-line" options={STATUSES} value={status} onChange={(value) => go({ status: value })} />
                            {endpoints.length > 0 && (
                                <select aria-label="端點" className="entry w-auto max-w-[16em] text-line" value={endpointId} onChange={(event) => go({ endpoint: event.target.value })}>
                                    <option value="">所有端點</option>
                                    {endpoints.map((endpoint) => <option key={endpoint.id} value={endpoint.id}>{endpoint.name}</option>)}
                                </select>
                            )}
                        </div>
                        {data.logs.length === 0 ? (
                            <p className="text-title leading-tight font-semibold tracking-[-.03em]">{status || endpointId ? '沒有這種紀錄' : '還沒有紀錄'}</p>
                        ) : (
                            <ul aria-busy={data.query !== query}>
                                {data.logs.map((log) => {
                                    const { message, fate, error: why } = received(log, endpoints.find((endpoint) => endpoint.id === log.endpointId), templates);
                                    return (
                                        <li key={log.id} className="relative flex items-baseline gap-x-8 py-2.5 max-[899px]:flex-wrap max-[899px]:gap-x-4" style={{ '--color': onBlack(message.color) } as CSSProperties}>
                                            <Link href={`/?log=${log.id}`} className="min-w-0 flex-1 truncate text-second leading-[1.25] font-semibold tracking-[-.02em] after:absolute after:inset-0 hover:underline max-[899px]:basis-full max-[899px]:text-line">
                                                <Words parts={headline(message)} />
                                            </Link>
                                            {fate === 'failed' && (
                                                <>
                                                    <span className="max-w-[18em] min-w-0 truncate text-red">{reason(why)}</span>
                                                    <button type="button" className="word relative" disabled={sending !== undefined} onClick={() => sendAgain(log.id)}>{sending === log.id ? '傳送中' : '再傳一次'}</button>
                                                </>
                                            )}
                                            {fate === 'waiting' && <span className="whitespace-nowrap text-dim">等範本</span>}
                                            {fate === 'kept' && <span className="whitespace-nowrap text-dim">只收下</span>}
                                            <span className="max-w-[12em] truncate text-dim">{nameOf(log.endpointId)}</span>
                                            <span className="w-[7.5em] text-right whitespace-nowrap text-dim max-[899px]:w-auto">{when(log.createdAt)}</span>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                    <div className="actions">
                        {data.pages > 1 && (
                            <>
                                <button type="button" className="pill" disabled={page <= 1} onClick={() => go({ page: page > 2 ? String(page - 1) : '' })}>上一頁</button>
                                <button type="button" className="pill" disabled={page >= data.pages} onClick={() => go({ page: String(page + 1) })}>下一頁</button>
                                <span className="mr-4 text-dim">第 {page} 頁，共 {data.pages} 頁</span>
                            </>
                        )}
                        {data.total > 0 && <button type="button" className="pill pill-red" onClick={() => setAsking(true)}>刪除這 {data.total} 則</button>}
                        {note}
                    </div>
                    <Ask open={asking} question={`刪除這 ${data.total} 則紀錄？`} yes="刪除" onYes={removeAll} onClose={() => setAsking(false)} />
                </>
            )}
        </main>
    );
}

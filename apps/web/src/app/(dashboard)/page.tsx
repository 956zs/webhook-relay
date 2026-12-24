'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { deleteLog, getEndpoints, getLog, getLogs, getTemplates, retryLog, type Endpoint, type Log, type Template } from '@/lib/api';
import { plain } from '@/lib/embed';
import { headline, received } from '@/lib/received';
import { hookUrl } from '@/lib/browser';
import { reason, when } from '@/lib/words';
import { BigMessage } from '@/components/message';
import { Raw } from '@/components/raw';
import { Address, CopyButton, Loading, Sentence, Top, useNote } from '@/components/ui';

const LISTED = 5;
const CHECK_EVERY = 5000;

interface Data {
    logs: Log[];
    endpoints: Endpoint[];
    templates: Template[];
}

/** Put a log on the screen without a trip to the server. */
const show = (id: string | undefined) => window.history.pushState(null, '', id ? `/?log=${id}` : '/');

export default function LatestPage() {
    const wanted = useSearchParams().get('log');
    const [data, setData] = useState<Data | null>(null);
    const [error, setError] = useState<string>();
    const [older, setOlder] = useState<Log | null>(null);
    const [arrived, setArrived] = useState<string>();
    const [rawOpen, setRawOpen] = useState(false);
    const [sending, setSending] = useState(false);
    const { note, done, fail, clear } = useNote();
    const newest = useRef<string>(undefined);

    const load = useCallback(async () => {
        const [logs, endpoints, templates] = await Promise.all([getLogs({ limit: 10 }), getEndpoints(), getTemplates()]);
        if (!logs.data || !endpoints.data || !templates.data) {
            setError(logs.error ?? endpoints.error ?? templates.error);
            return;
        }
        const first = logs.data[0]?.id;
        if (newest.current !== undefined && first && first !== newest.current) setArrived(first);
        newest.current = first ?? '';
        setError(undefined);
        setData({ logs: logs.data, endpoints: endpoints.data, templates: templates.data });
    }, []);

    // A webhook can come in at any moment: look for one while somebody is looking at the page.
    useEffect(() => {
        const start = setTimeout(load);
        const check = setInterval(async () => {
            if (document.hidden) return;
            const res = await getLogs({ limit: 1 });
            if (res.data && (res.data[0]?.id ?? '') !== newest.current) await load();
        }, CHECK_EVERY);
        return () => {
            clearTimeout(start);
            clearInterval(check);
        };
    }, [load]);

    const listed = data?.logs.find((log) => log.id === wanted);
    useEffect(() => {
        if (!wanted || !data || listed) return;
        let current = true;
        void getLog(wanted).then((res) => {
            if (!current) return;
            if (res.data) setOlder(res.data);
            else show(undefined);
        });
        return () => {
            current = false;
        };
    }, [wanted, data, listed]);

    const log = wanted ? listed ?? (older?.id === wanted ? older : undefined) : data?.logs[0];
    const endpoint = data?.endpoints.find((candidate) => candidate.id === log?.endpointId);
    const shown = useMemo(() => (data && log ? received(log, endpoint, data.templates) : undefined), [data, log, endpoint]);

    async function sendAgain() {
        if (!log) return;
        setSending(true);
        clear();
        const res = await retryLog(log.id);
        setSending(false);
        await load();
        if (res.logId) show(undefined);
        if (res.success) done(!res.logId ? '這種事件設成不理會，沒有送出' : endpoint?.captureMode ? '收下了，這個端點只收不送' : '送到了');
        else if (!res.logId) fail(`沒送到：${reason(res.error)}`); // else the new entry says why
    }

    async function remove() {
        if (!log) return;
        setRawOpen(false);
        const res = await deleteLog(log.id);
        if (!res.success) return fail(reason(res.error, '沒有刪掉'));
        newest.current = undefined;
        show(undefined);
        await load();
    }

    if (!data) {
        return (
            <main className="screen">
                <Top><span /></Top>
                {error ? <Sentence actions={<button type="button" className="pill pill-white" onClick={load}>再試一次</button>}>{reason(error)}</Sentence> : <Loading />}
            </main>
        );
    }

    if (data.endpoints.length === 0) {
        return (
            <main className="screen">
                <Top><span /></Top>
                <Sentence actions={<Link href="/endpoints?new" className="pill pill-white">新增端點</Link>}>還沒有端點</Sentence>
            </main>
        );
    }

    if (!log || !shown) {
        const [first] = data.endpoints;
        return (
            <main className="screen">
                <Top><span /></Top>
                {wanted ? <Loading /> : (
                    <Sentence actions={(
                        <>
                            <CopyButton text={hookUrl(first.slug)} className="pill pill-white">複製網址</CopyButton>
                            <span className="min-w-0 text-dim"><Address slug={first.slug} /></span>
                        </>
                    )}
                    >
                        還沒收到任何訊息
                    </Sentence>
                )}
            </main>
        );
    }

    const { message, fate, template } = shown;
    const name = endpoint?.name ?? '';
    const from = `endpoint=${log.endpointId}&log=${log.id}`;
    const toTemplate = template ? `/templates/${template.id}?${from}` : `/templates/new?${from}`;
    const again = <button type="button" className={`pill ${fate === 'failed' ? 'pill-white' : ''}`} disabled={sending} onClick={sendAgain}>{sending ? '傳送中' : '再傳一次'}</button>;
    const toEditor = <Link href={toTemplate} className={`pill ${fate === 'failed' ? '' : 'pill-white'}`}>{template ? '編輯範本' : '建立範本'}</Link>;

    return (
        <main className="screen screen-fixed">
            <Top>
                {endpoint && <Link href={`/endpoints/${endpoint.id}`} className="truncate hover:underline">{name}</Link>}
                <span className="whitespace-nowrap text-dim">{when(log.createdAt)}</span>
            </Top>

            {fate === 'waiting' ? (
                <h1 className="max-w-[10em] self-center break-keep wrap-anywhere text-huge leading-[1.12] tracking-[-.035em]">
                    {name}
                    <br />
                    還沒有範本
                </h1>
            ) : (
                <BigMessage id={log.id} message={message} arrives={log.id === arrived} />
            )}

            <div className="flex items-end justify-between gap-12 max-[899px]:flex-col max-[899px]:items-stretch max-[899px]:gap-7">
                <div className="grid gap-5">
                    {fate === 'failed' && <p className="max-w-[34em] text-line text-red">沒送到：{reason(shown.error)}</p>}
                    <div className="actions">
                        {fate === 'failed' ? <>{again}{toEditor}</> : fate === 'waiting' ? toEditor : <>{toEditor}{again}</>}
                        <button type="button" className="pill" onClick={() => setRawOpen(true)}>原始內容</button>
                        {note}
                    </div>
                </div>
                <ul className="min-w-0 text-right text-[21px] leading-[1.9] max-[899px]:text-left max-[899px]:text-base">
                    {data.logs.slice(0, LISTED).map((entry) => {
                        const source = data.endpoints.find((candidate) => candidate.id === entry.endpointId);
                        const other = received(entry, source, data.templates);
                        const words = other.fate === 'waiting' ? `${source?.name ?? ''} 等範本` : `${plain(headline(other.message))}${other.fate === 'failed' ? ' 沒送到' : ''}`;
                        const chosen = entry.id === log.id;
                        return (
                            <li key={entry.id}>
                                <button
                                    type="button"
                                    aria-current={chosen}
                                    className={`max-w-[min(24em,42vw)] truncate align-bottom hover:text-white max-[899px]:max-w-full ${other.fate === 'failed' ? 'text-red' : chosen ? 'text-white' : 'text-dim'} ${chosen ? 'font-semibold' : ''}`}
                                    onClick={() => {
                                        clear();
                                        show(entry.id === data.logs[0].id ? undefined : entry.id);
                                    }}
                                >
                                    {words}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </div>
            <Raw log={log} name={name} open={rawOpen} onClose={() => setRawOpen(false)} onDelete={remove} />
        </main>
    );
}

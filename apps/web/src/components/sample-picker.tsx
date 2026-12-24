'use client';

import { useEffect, useState } from 'react';
import { getLogs, type Endpoint, type Log, type Template } from '@/lib/api';
import { plain } from '@/lib/embed';
import { eventOf, headline, received } from '@/lib/received';
import { reason, when } from '@/lib/words';
import { Dialog, Loading } from '@/components/ui';

/** Received requests, sorted by the event they carry. */
function byEvent(logs: Log[]): Array<[string, Log[]]> {
    const groups = new Map<string, Log[]>();
    for (const log of logs) {
        const event = eventOf(log) ?? '';
        groups.set(event, [...(groups.get(event) ?? []), log]);
    }
    return [...groups];
}

export function SamplePicker({ open, onClose, endpoints, templates, first, onPick }: {
    open: boolean;
    onClose: () => void;
    endpoints: Endpoint[];
    templates: Template[];
    /** The endpoint to begin with. */
    first?: string;
    onPick: (log: Log) => void;
}) {
    const [chosen, setChosen] = useState<string>();
    const endpointId = chosen ?? first ?? endpoints[0]?.id;
    const [found, setFound] = useState<{ endpointId: string; logs?: Log[]; error?: string }>();

    useEffect(() => {
        if (!open || !endpointId) return;
        let current = true;
        void getLogs({ endpointId, limit: 100 }).then((res) => {
            if (current) setFound({ endpointId, logs: res.data, error: res.error });
        });
        return () => {
            current = false;
        };
    }, [open, endpointId]);

    const ready = found?.endpointId === endpointId ? found : undefined;

    return (
        <Dialog open={open} onClose={onClose} label="用收到的訊息試">
            <div className="screen">
                <header className="flex min-h-11 items-center justify-between gap-6">
                    {endpoints.length > 0 ? (
                        <select aria-label="端點" className="entry max-w-[16em] text-line font-semibold" value={endpointId} onChange={(event) => setChosen(event.target.value)}>
                            {endpoints.map((endpoint) => <option key={endpoint.id} value={endpoint.id}>{endpoint.name}</option>)}
                        </select>
                    ) : <span />}
                    <button type="button" className="pill" data-first onClick={onClose}>關閉</button>
                </header>
                <div className="py-12">
                    {endpoints.length === 0 ? <p className="text-second font-semibold">還沒有端點</p>
                        : ready?.error ? <p className="text-red">{reason(ready.error)}</p>
                            : !ready?.logs ? <Loading />
                                : ready.logs.length === 0 ? <p className="text-second font-semibold">這個端點還沒收到訊息</p>
                                    : byEvent(ready.logs).map(([event, logs]) => (
                                        <section key={event} className="mb-10">
                                            {event && <h2 className="mb-1 font-mono text-base font-medium text-dim">{event}</h2>}
                                            <ul>
                                                {logs.map((log) => (
                                                    <li key={log.id}>
                                                        <button type="button" className="flex w-full items-baseline gap-8 py-1.5 text-left hover:underline" onClick={() => onPick(log)}>
                                                            <span className="min-w-0 flex-1 truncate text-line font-semibold">
                                                                {plain(headline(received(log, endpoints.find((endpoint) => endpoint.id === log.endpointId), templates).message))}
                                                            </span>
                                                            <span className="text-dim">{when(log.createdAt)}</span>
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        </section>
                                    ))}
                </div>
            </div>
        </Dialog>
    );
}

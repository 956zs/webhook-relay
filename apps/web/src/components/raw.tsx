'use client';

import type { Log } from '@/lib/api';
import { eventOf } from '@/lib/received';
import { reason, when } from '@/lib/words';
import { CopyButton, Dialog } from '@/components/ui';

function pretty(json: string | null): string {
    try {
        return JSON.stringify(JSON.parse(json ?? ''), null, 2);
    } catch {
        return json ?? '';
    }
}

function Json({ name, json }: { name: string; json: string | null }) {
    if (!json) return null;
    const text = pretty(json);
    return (
        <section className="min-w-0">
            <div className="flex items-baseline gap-5">
                <h2 className="text-second leading-tight tracking-[-.02em]">{name}</h2>
                <CopyButton text={text} className="word">複製</CopyButton>
            </div>
            <pre tabIndex={0} className="mt-4 font-mono text-base leading-relaxed break-words whitespace-pre-wrap">{text}</pre>
        </section>
    );
}

/** What came in and what went out, letter by letter. */
export function Raw({ log, name, open, onClose, onDelete }: { log: Log; name: string; open: boolean; onClose: () => void; onDelete: () => void }) {
    const event = eventOf(log);
    return (
        <Dialog open={open} onClose={onClose} label="原始內容">
            <div className="screen">
                <header className="flex min-h-11 flex-wrap items-center justify-between gap-4">
                    <p className="flex flex-wrap items-baseline gap-x-4">
                        <span>{name}</span>
                        <span className="text-dim">{when(log.createdAt)}</span>
                        {event && <span className="text-dim">{event}</span>}
                        {log.responseStatus && <span className="text-dim">Discord 回了 {log.responseStatus}</span>}
                    </p>
                    <button type="button" className="pill" data-first onClick={onClose}>關閉</button>
                </header>
                <div className="my-10 grid content-start gap-x-16 gap-y-12 lg:grid-cols-2">
                    {log.errorMessage && (
                        <section className="lg:col-span-2">
                            <h2 className="text-second leading-tight text-red">{reason(log.errorMessage)}</h2>
                            <pre className="mt-4 font-mono text-base break-words whitespace-pre-wrap">{pretty(log.errorMessage)}</pre>
                        </section>
                    )}
                    <Json name="收到的" json={log.requestBody} />
                    <Json name="傳給 Discord 的" json={log.transformedPayload} />
                    <Json name="標頭" json={log.requestHeaders} />
                </div>
                <div className="actions">
                    <button type="button" className="pill pill-red" onClick={onDelete}>刪除這則紀錄</button>
                </div>
            </div>
        </Dialog>
    );
}

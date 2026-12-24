'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createEndpoint, getEndpoints, getTemplates, type Endpoint, type Template } from '@/lib/api';
import { hookUrl } from '@/lib/browser';
import { reason } from '@/lib/words';
import { Address, CopyButton, Dialog, Loading, Sentence, Setting, Top, useNote } from '@/components/ui';

const EMPTY = { name: '', slug: '', discordWebhookUrl: '', captureMode: true };

export default function EndpointsPage() {
    const router = useRouter();
    const creating = useSearchParams().has('new');
    const [endpoints, setEndpoints] = useState<Endpoint[] | null>(null);
    const [templates, setTemplates] = useState<Template[]>([]);
    const [error, setError] = useState<string>();

    const load = useCallback(async () => {
        const [all, known] = await Promise.all([getEndpoints(), getTemplates()]);
        if (!all.data) return setError(all.error);
        setError(undefined);
        setEndpoints(all.data);
        setTemplates(known.data ?? []);
    }, []);

    useEffect(() => {
        const start = setTimeout(load);
        return () => clearTimeout(start);
    }, [load]);

    const create = <Link href="/endpoints?new" scroll={false} className="pill pill-white">新增端點</Link>;

    return (
        <main className="screen">
            <Top />
            {!endpoints ? (
                error ? <Sentence actions={<button type="button" className="pill pill-white" onClick={load}>再試一次</button>}>{reason(error)}</Sentence> : <div className="py-14"><Loading /></div>
            ) : endpoints.length === 0 ? (
                <Sentence actions={create}>還沒有端點</Sentence>
            ) : (
                <>
                    <ul className="self-center py-14">
                        {endpoints.map((endpoint) => (
                            <EndpointRow key={endpoint.id} endpoint={endpoint} template={templates.find((template) => template.id === endpoint.templateId)} />
                        ))}
                    </ul>
                    <div className="actions">{create}</div>
                </>
            )}
            <CreateEndpoint open={creating} onClose={() => router.push('/endpoints', { scroll: false })} onCreated={load} />
        </main>
    );
}

function EndpointRow({ endpoint, template }: { endpoint: Endpoint; template?: Template }) {
    const state = !endpoint.isActive
        ? '停用'
        : endpoint.captureMode
            ? endpoint.capturedPayload ? (template ? '只收不送' : '等範本') : '等第一則'
            : template ? '' : '原樣轉送';
    return (
        <li className="flex items-baseline gap-x-8 gap-y-1 py-2 max-[899px]:flex-wrap max-[899px]:py-3">
            <Link href={`/endpoints/${endpoint.id}`} className={`min-w-0 flex-1 text-title leading-[1.15] font-semibold tracking-[-.035em] break-words hover:underline max-[899px]:basis-auto ${endpoint.isActive ? '' : 'text-dim'}`}>
                {endpoint.name}
            </Link>
            <div className="ml-auto flex items-baseline gap-8">
                <span className="text-dim">{state}</span>
                <CopyButton text={hookUrl(endpoint.slug)} className="word">複製網址</CopyButton>
            </div>
        </li>
    );
}

function CreateEndpoint({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => Promise<void> }) {
    const [form, setForm] = useState(EMPTY);
    const [created, setCreated] = useState<Endpoint | null>(null);
    const [saving, setSaving] = useState(false);
    const { note, fail, clear } = useNote();

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        setSaving(true);
        clear();
        const res = await createEndpoint(form);
        setSaving(false);
        if (!res.success || !res.data) return fail(`沒有新增：${reason(res.error)}`);
        setCreated(res.data);
        await onCreated();
    }

    function close() {
        onClose();
        setForm(EMPTY);
        setCreated(null);
        clear();
    }

    return (
        <Dialog open={open} onClose={close} label="新增端點">
            {created ? (
                <div className="screen">
                    <span />
                    <div className="self-center py-10">
                        <p className="text-second leading-tight font-semibold">把「{created.name}」的 webhook 送到這裡</p>
                        <p className="mt-8 text-[clamp(24px,5.3vw,76px)] leading-[1.2] font-semibold tracking-[-.03em]"><Address slug={created.slug} /></p>
                    </div>
                    <div className="actions">
                        <CopyButton text={hookUrl(created.slug)} className="pill pill-white">複製網址</CopyButton>
                        <button type="button" className="pill" onClick={close}>完成</button>
                    </div>
                </div>
            ) : (
                <form className="screen" onSubmit={submit}>
                    <span />
                    <div className="self-center py-10">
                        <input
                            data-first
                            required
                            aria-label="端點名稱"
                            placeholder="端點名稱"
                            className="entry mb-12 text-title leading-[1.2] font-semibold tracking-[-.035em]"
                            value={form.name}
                            onChange={(event) => setForm({ ...form, name: event.target.value })}
                        />
                        <Setting name="Discord 網址">
                            {(id) => <input id={id} required type="url" className="entry" placeholder="https://discord.com/api/webhooks/" value={form.discordWebhookUrl} onChange={(event) => setForm({ ...form, discordWebhookUrl: event.target.value })} />}
                        </Setting>
                        <Setting name="網址名稱">
                            {(id) => <input id={id} className="entry" placeholder="空著就自動取一個" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} />}
                        </Setting>
                        <Setting name="先收一則再設範本">
                            {(id) => <input id={id} type="checkbox" className="size-5 accent-white" checked={form.captureMode} onChange={(event) => setForm({ ...form, captureMode: event.target.checked })} />}
                        </Setting>
                    </div>
                    <div className="actions">
                        <button type="submit" className="pill pill-white" disabled={saving}>新增端點</button>
                        <button type="button" className="pill" onClick={close}>取消</button>
                        {note}
                    </div>
                </form>
            )}
        </Dialog>
    );
}

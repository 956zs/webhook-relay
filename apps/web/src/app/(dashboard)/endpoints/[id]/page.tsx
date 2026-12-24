'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { deleteEndpoint, getEndpoint, getLogs, getTemplates, updateEndpoint, type EndpointDetail, type Template } from '@/lib/api';
import { hookUrl } from '@/lib/browser';
import { readEvents, routedEvent } from '@/lib/received';
import { reason } from '@/lib/words';
import { Ask, Choice, CopyButton, Loading, Secret, Sentence, Setting, Top, useNote } from '@/components/ui';

type Mode = 'send' | 'keep' | 'off';

const MODES: Array<{ value: Mode; name: string }> = [
    { value: 'send', name: '轉送' },
    { value: 'keep', name: '只收不送' },
    { value: 'off', name: '停用' },
];

/** What happens to an event: a template's id, or one of these. */
const DEFAULT = '';
const IGNORED = 'ignored';

interface Form {
    name: string;
    slug: string;
    discordWebhookUrl: string;
    secretToken: string;
    mode: Mode;
    captureMode: boolean;
    templateId: string;
    events: Record<string, string>;
}

function formOf(endpoint: EndpointDetail, seen: string[]): Form {
    const { templates, ignored } = readEvents(endpoint);
    const events: Record<string, string> = Object.fromEntries(seen.map((event) => [event, DEFAULT]));
    // The relay looks at the ignored events first, so they win here too.
    Object.assign(events, templates, Object.fromEntries(ignored.map((event) => [event, IGNORED])));
    return {
        name: endpoint.name,
        slug: endpoint.slug,
        discordWebhookUrl: endpoint.discordWebhookUrl,
        secretToken: endpoint.secretToken ?? '',
        mode: endpoint.isActive ? (endpoint.captureMode ? 'keep' : 'send') : 'off',
        captureMode: endpoint.captureMode,
        templateId: endpoint.templateId ?? DEFAULT,
        events,
    };
}

export default function EndpointPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    const [endpoint, setEndpoint] = useState<EndpointDetail | null>(null);
    const [templates, setTemplates] = useState<Template[]>([]);
    const [form, setForm] = useState<Form | null>(null);
    const [error, setError] = useState<string>();
    const [saving, setSaving] = useState(false);
    const [asking, setAsking] = useState(false);
    const [newEvent, setNewEvent] = useState('');
    const { note, done, fail, clear } = useNote();

    const load = useCallback(async () => {
        const [found, known, logs] = await Promise.all([getEndpoint(id), getTemplates(), getLogs({ endpointId: id, limit: 100 })]);
        if (!found.data) return setError(found.error);
        setError(undefined);
        setEndpoint(found.data);
        setTemplates(known.data ?? []);
        const seen = new Set((logs.data ?? []).map(routedEvent).filter((event) => event !== undefined));
        setForm(formOf(found.data, [...seen].sort()));
    }, [id]);

    useEffect(() => {
        const start = setTimeout(load);
        return () => clearTimeout(start);
    }, [load]);

    if (!endpoint || !form) {
        return (
            <main className="screen">
                <Top><Link href="/endpoints" className="word">所有端點</Link></Top>
                {error ? <Sentence actions={<Link href="/endpoints" className="pill pill-white">所有端點</Link>}>{reason(error)}</Sentence> : <div className="py-14"><Loading /></div>}
            </main>
        );
    }

    const change = (changes: Partial<Form>) => {
        clear();
        setForm({ ...form, ...changes });
    };

    async function save(event: React.FormEvent) {
        event.preventDefault();
        if (!form) return;
        setSaving(true);
        clear();
        const events = Object.entries(form.events);
        const routes = events.filter(([, to]) => to !== DEFAULT && to !== IGNORED);
        const ignored = events.filter(([, to]) => to === IGNORED).map(([name]) => name);
        const res = await updateEndpoint(id, {
            name: form.name,
            slug: form.slug,
            discordWebhookUrl: form.discordWebhookUrl,
            secretToken: form.secretToken || null,
            isActive: form.mode !== 'off',
            captureMode: form.mode === 'off' ? form.captureMode : form.mode === 'keep',
            templateId: form.templateId || null,
            eventTemplates: routes.length > 0 ? JSON.stringify(Object.fromEntries(routes)) : null,
            ignoredEvents: ignored.length > 0 ? JSON.stringify(ignored) : null,
        });
        setSaving(false);
        if (!res.success || !res.data) return fail(`沒有儲存：${reason(res.error)}`);
        setEndpoint(res.data);
        done('已儲存');
    }

    async function remove() {
        const res = await deleteEndpoint(id);
        if (res.success) router.push('/endpoints');
        else fail(`沒有刪除：${reason(res.error)}`);
    }

    function addEvent() {
        const event = newEvent.trim();
        if (!form || !event) return;
        if (!(event in form.events)) change({ events: { ...form.events, [event]: DEFAULT } });
        setNewEvent('');
    }

    const ready = endpoint.captureMode && Boolean(endpoint.capturedPayload) && !endpoint.templateId;
    const editTemplate = form.templateId ? `/templates/${form.templateId}?endpoint=${id}` : `/templates/new?endpoint=${id}`;
    const options = templates.map((template) => <option key={template.id} value={template.id}>{template.name}</option>);

    return (
        <main>
            <form className="screen" onSubmit={save}>
                <Top><Link href="/endpoints" className="word">所有端點</Link></Top>

                <div className="self-center py-12">
                    <input
                        required
                        aria-label="端點名稱"
                        className="entry text-title leading-[1.2] font-semibold tracking-[-.035em]"
                        value={form.name}
                        onChange={(event) => change({ name: event.target.value })}
                    />
                    <div className="mt-8 mb-12 flex flex-wrap items-center gap-x-6 gap-y-4 text-second leading-tight font-semibold tracking-[-.02em] max-[899px]:text-line">
                        <label className="flex max-w-full min-w-0 items-baseline max-[899px]:flex-wrap">
                            <span className="text-dim">{hookUrl('')}</span>
                            <input required aria-label="網址名稱" className="entry field-sizing-content max-w-full" value={form.slug} onChange={(event) => change({ slug: event.target.value })} />
                        </label>
                        <CopyButton text={hookUrl(endpoint.slug)}>複製網址</CopyButton>
                    </div>

                    <Choice label="收到之後" className="mb-6 text-second" options={MODES} value={form.mode} onChange={(mode) => change({ mode })} />

                    <Setting name="Discord 網址">
                        {(field) => <input id={field} required type="url" className="entry" value={form.discordWebhookUrl} onChange={(event) => change({ discordWebhookUrl: event.target.value })} />}
                    </Setting>
                    <Setting name="密鑰">
                        {(field) => (
                            <>
                                <Secret id={field} value={form.secretToken} placeholder="沒有設，誰都能送" onChange={(secretToken) => change({ secretToken })} />
                                {form.secretToken && <p className="mt-2 text-base text-dim">對方要在 X-Webhook-Secret 標頭帶上它</p>}
                            </>
                        )}
                    </Setting>
                    <Setting name="範本" action={<Link href={editTemplate} className="word">{form.templateId ? '編輯' : '建立'}</Link>}>
                        {(field) => (
                            <select id={field} className="entry" value={form.templateId} onChange={(event) => change({ templateId: event.target.value })}>
                                <option value={DEFAULT}>沒有，原樣轉送</option>
                                {options}
                            </select>
                        )}
                    </Setting>

                    {Object.entries(form.events).map(([event, to]) => (
                        <Setting
                            key={event}
                            name={event}
                            action={to !== DEFAULT && to !== IGNORED ? <Link href={`/templates/${to}?endpoint=${id}`} className="word">編輯</Link> : undefined}
                        >
                            {(field) => (
                                <select id={field} className="entry" value={to} onChange={(change_) => change({ events: { ...form.events, [event]: change_.target.value } })}>
                                    <option value={DEFAULT}>和其他事件一樣</option>
                                    <option value={IGNORED}>不理會</option>
                                    {to !== DEFAULT && to !== IGNORED && !templates.some((template) => template.id === to) && <option value={to}>已刪除的範本</option>}
                                    {options}
                                </select>
                            )}
                        </Setting>
                    ))}
                    <Setting name="加一種事件" action={newEvent.trim() ? <button type="button" className="word" onClick={addEvent}>加入</button> : undefined}>
                        {(field) => (
                            <input
                                id={field}
                                className="entry"
                                placeholder="X-Webhook-Event 的值"
                                value={newEvent}
                                onChange={(event) => setNewEvent(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                                    event.preventDefault();
                                    addEvent();
                                }}
                            />
                        )}
                    </Setting>
                </div>

                <div className="actions">
                    {ready && <Link href={`/templates/new?endpoint=${id}`} className="pill pill-white">用收到的那則建立範本</Link>}
                    <button type="submit" className={`pill ${ready ? '' : 'pill-white'}`} disabled={saving}>{saving ? '儲存中' : '儲存'}</button>
                    <Link href={`/logs?endpoint=${id}`} className="pill">紀錄</Link>
                    <button type="button" className="pill pill-red" onClick={() => setAsking(true)}>刪除</button>
                    {note}
                </div>
            </form>
            <Ask open={asking} question={`刪除「${endpoint.name}」和它的所有紀錄？`} yes="刪除" onYes={remove} onClose={() => setAsking(false)} />
        </main>
    );
}

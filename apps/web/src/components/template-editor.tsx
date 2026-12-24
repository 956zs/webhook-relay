'use client';

import { useMemo, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createTemplate, deleteTemplate, updateEndpoint, updateTemplate, type Endpoint, type Log, type Template } from '@/lib/api';
import { generateTemplateWithAI } from '@/lib/ai-generate';
import { DEFAULT_COLOR, hex, onBlack } from '@/lib/color';
import { insertVariable, longestWord, messageFrom, partsOf, readConfig, tidyConfig, usedPaths, type EmbedConfig, type EmbedField, type Payload } from '@/lib/embed';
import { bodyOf, eventOf } from '@/lib/received';
import { reason } from '@/lib/words';
import { EmbedPreview } from '@/components/embed-preview';
import { Words } from '@/components/message';
import { PayloadTree } from '@/components/payload-tree';
import { SamplePicker } from '@/components/sample-picker';
import { Ask, Dialog, Setting, Top, useNote } from '@/components/ui';

const COLORS = [
    { color: 5814783, name: '藍' },
    { color: 3066993, name: '綠' },
    { color: 15158332, name: '紅' },
    { color: 3447003, name: '深藍' },
    { color: 16776960, name: '黃' },
];

/** The lines a message can have besides its title, each with the word that adds it. */
type Extra = 'author' | 'text' | 'footer' | 'url' | 'image' | 'thumbnail' | 'authorUrl' | 'authorIcon' | 'footerIcon';

const EXTRAS: Array<{ id: Extra; name: string; needs?: Extra }> = [
    { id: 'author', name: '作者' },
    { id: 'text', name: '說明' },
    { id: 'footer', name: '頁尾' },
    { id: 'image', name: '大圖' },
    { id: 'thumbnail', name: '縮圖' },
    { id: 'url', name: '標題連結' },
    { id: 'authorUrl', name: '作者連結', needs: 'author' },
    { id: 'authorIcon', name: '作者圖示', needs: 'author' },
    { id: 'footerIcon', name: '頁尾圖示', needs: 'footer' },
];

function read(config: EmbedConfig, id: Extra | 'title'): string {
    switch (id) {
        case 'title': return config.title ?? '';
        case 'text': return config.description ?? '';
        case 'url': return config.url ?? '';
        case 'author': return config.author?.name ?? '';
        case 'authorUrl': return config.author?.url ?? '';
        case 'authorIcon': return config.author?.iconUrl ?? '';
        case 'footer': return config.footer?.text ?? '';
        case 'footerIcon': return config.footer?.iconUrl ?? '';
        case 'image': return config.image?.url ?? '';
        case 'thumbnail': return config.thumbnail?.url ?? '';
    }
}

function write(config: EmbedConfig, id: Extra | 'title', value: string): EmbedConfig {
    switch (id) {
        case 'title': return { ...config, title: value };
        case 'text': return { ...config, description: value };
        case 'url': return { ...config, url: value };
        case 'author': return { ...config, author: { ...config.author, name: value } };
        case 'authorUrl': return { ...config, author: { ...config.author, url: value } };
        case 'authorIcon': return { ...config, author: { ...config.author, iconUrl: value } };
        case 'footer': return { ...config, footer: { ...config.footer, text: value } };
        case 'footerIcon': return { ...config, footer: { ...config.footer, iconUrl: value } };
        case 'image': return { ...config, image: { url: value } };
        case 'thumbnail': return { ...config, thumbnail: { url: value } };
    }
}

type Areas = RefObject<Map<string, HTMLTextAreaElement>>;

/** A line of the message. It shows what comes out of it, and what is written in it while it is edited. */
function Line({ id, inputId, label, hint = label, value, payload, areas, multiline = false, locked, className = '', onChange, onFocus, onLeave }: {
    id: string;
    inputId?: string;
    label: string;
    /** Stands there while the line is empty. */
    hint?: string;
    value: string;
    payload: Payload;
    areas: Areas;
    multiline?: boolean;
    locked: boolean;
    className?: string;
    onChange: (value: string) => void;
    onFocus: (id: string) => void;
    onLeave?: () => void;
}) {
    return (
        <div className={`line ${className}`} style={{ '--longest': longestWord(value) } as CSSProperties}>
            <span className="line-size" aria-hidden>{value}{'\u200b'}</span>
            <span className="line-shown" aria-hidden>
                {value ? <Words parts={partsOf(value, payload)} open /> : <span className="text-dim">{hint}</span>}
                {'\u200b'}
            </span>
            <textarea
                ref={(element) => {
                    if (element) areas.current.set(id, element);
                    else areas.current.delete(id);
                }}
                id={inputId}
                rows={1}
                aria-label={label}
                spellCheck={false}
                readOnly={locked}
                value={value}
                onFocus={() => onFocus(id)}
                onBlur={onLeave}
                onChange={(event) => onChange(multiline ? event.target.value : event.target.value.replace(/\n/g, ' '))}
                onKeyDown={(event) => {
                    if (!multiline && event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault();
                }}
            />
        </div>
    );
}

const EXAMPLE: Payload = {
    title: '第一篇文章',
    description: '這是一段說明',
    author: { name: '小夏', avatar: 'https://example.com/avatar.png' },
    url: 'https://example.com/posts/1',
};

export function TemplateEditor({ template, templates, endpoint, endpoints, sample }: {
    /** Nothing yet when a new one is made. */
    template?: Template;
    templates: Template[];
    /** The endpoint this template is made for: saving puts it to work there. */
    endpoint?: Endpoint;
    endpoints: Endpoint[];
    /** The received request the template is tried with. */
    sample?: Log;
}) {
    const router = useRouter();
    const locked = template?.isBuiltin ?? false;
    const [name, setName] = useState(template?.name ?? endpoint?.name ?? '');
    const [description, setDescription] = useState(template?.description ?? '');
    const [eventType, setEventType] = useState(template?.eventType ?? (sample && !template ? eventOf(sample) : undefined) ?? '');
    const [config, setConfig] = useState<EmbedConfig>(() => (template ? readConfig(template.embedConfig) : { title: '', color: DEFAULT_COLOR }));
    const [payload, setPayload] = useState<Payload>(() => (sample ? bodyOf(sample) : EXAMPLE));
    const [added, setAdded] = useState<Extra[]>([]);
    const [pasting, setPasting] = useState<string>();
    const [open, setOpen] = useState<'samples' | 'discord' | 'delete'>();
    const [busy, setBusy] = useState<'save' | 'ai'>();
    const { note, done, fail, clear } = useNote();
    const areas = useRef(new Map<string, HTMLTextAreaElement>());
    const nameField = useRef<HTMLInputElement>(null);
    const last = useRef('title');

    const used = useMemo(() => usedPaths(config), [config]);
    const fields = config.fields ?? [];
    const visible = (id: Extra) => added.includes(id) || read(config, id) !== '';

    const update = (next: EmbedConfig) => {
        clear();
        setConfig(next);
    };
    const updateField = (index: number, changes: Partial<EmbedField>) =>
        update({ ...config, fields: fields.map((field, at) => (at === index ? { ...field, ...changes } : field)) });

    /** The line `id` with another text in it. */
    function withLine(id: string, value: string): EmbedConfig {
        const field = /^field-(\d+)-(name|value)$/.exec(id);
        if (!field) return write(config, id as Extra | 'title', value);
        return { ...config, fields: fields.map((own, index) => (index === Number(field[1]) ? { ...own, [field[2]]: value } : own)) };
    }

    /** Make a change and put the cursor into the line `id`, before the next key can arrive. */
    function changeAt(id: string, change: () => void, caret?: number) {
        flushSync(change);
        const area = areas.current.get(id);
        area?.focus();
        if (caret !== undefined) area?.setSelectionRange(caret, caret);
    }

    /** Put a value of the payload into the line that was edited last. */
    function pick(path: string) {
        if (locked) return;
        const id = areas.current.has(last.current) ? last.current : 'title';
        const area = areas.current.get(id);
        if (!area) return;
        const { line, caret } = insertVariable(area.value, area.selectionStart, area.selectionEnd, path);
        changeAt(id, () => update(withLine(id, line)), caret);
    }

    function add(id: Extra) {
        changeAt(id, () => setAdded([...added, id]));
    }

    function addField() {
        changeAt(`field-${fields.length}-name`, () => update({ ...config, fields: [...fields, { name: '', value: '', inline: true }] }));
    }

    async function save(asNew: boolean) {
        if (!name.trim()) {
            fail('先幫範本取個名字');
            nameField.current?.focus();
            return;
        }
        setBusy('save');
        clear();
        const data = { name: name.trim(), description, eventType: eventType || undefined, embedConfig: JSON.stringify(tidyConfig(config)) };
        const res = template && !asNew ? await updateTemplate(template.id, data) : await createTemplate(data);
        if (!res.success || !res.data) {
            setBusy(undefined);
            return fail(`沒有儲存：${reason(res.error)}`);
        }
        if (endpoint && endpoint.templateId !== res.data.id && (!template || asNew)) {
            const applied = await updateEndpoint(endpoint.id, { templateId: res.data.id, captureMode: false });
            setBusy(undefined);
            if (!applied.success) return fail(`範本存好了，但沒有用在 ${endpoint.name}：${reason(applied.error)}`);
            return router.push(`/endpoints/${endpoint.id}`);
        }
        setBusy(undefined);
        if (template && !asNew) done('已儲存');
        else router.push('/templates');
    }

    async function generate() {
        if (!localStorage.getItem('ai_api_key')) return fail('先到設定填 AI 金鑰');
        setBusy('ai');
        clear();
        try {
            setConfig(await generateTemplateWithAI(payload, eventType || undefined));
            done('寫好了，還沒儲存');
        } catch (error) {
            fail(`AI 沒有寫出來：${reason(error instanceof Error ? error.message : undefined)}`);
        }
        setBusy(undefined);
    }

    function applyPasted() {
        try {
            const value: unknown = JSON.parse(pasting ?? '');
            if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('not an object');
            setPayload(value as Payload);
            setPasting(undefined);
            clear();
        } catch {
            fail('這不是完整的 JSON 物件');
        }
    }

    async function remove() {
        if (!template) return;
        const res = await deleteTemplate(template.id);
        if (res.success) router.push('/templates');
        else fail(`沒有刪除：${reason(res.error)}`);
    }

    const line = (id: Extra | 'title', label: string, className: string, more: { multiline?: boolean; hint?: string; inputId?: string } = {}) => (
        <Line
            {...more}
            id={id}
            label={label}
            value={read(config, id)}
            payload={payload}
            areas={areas}
            locked={locked}
            className={className}
            onChange={(value) => update(write(config, id, value))}
            onFocus={(focused) => (last.current = focused)}
            onLeave={id === 'title' ? undefined : () => setAdded((now) => now.filter((own) => own !== id))}
        />
    );
    const link = (id: Extra, label: string) => visible(id) && <Setting key={id} name={label}>{(inputId) => line(id, label, '', { hint: 'https://', inputId })}</Setting>;
    const missing = EXTRAS.filter(({ id, needs }) => !visible(id) && (!needs || visible(needs)));

    /** Leaving a line changes its height. It keeps the cursor while a button is pressed, or the button would move away under the pointer. */
    function keepLine(event: MouseEvent) {
        if ((event.target as Element).closest('button, label')) event.preventDefault();
    }

    return (
        <main className="screen lg:h-dvh" style={{ '--color': onBlack(config.color) } as CSSProperties} onMouseDown={keepLine}>
            <Top>
                <Link href={endpoint ? `/endpoints/${endpoint.id}` : '/templates'} className="word">{endpoint ? endpoint.name : '所有範本'}</Link>
            </Top>

            <div className="grid min-h-0 grid-cols-[minmax(0,1fr)] gap-x-20 gap-y-12 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(300px,28vw)]">
                <div className="min-h-0 lg:-ml-6 lg:overflow-y-auto lg:pl-6 lg:pr-2 [scrollbar-width:thin] [scrollbar-color:rgb(255_255_255/.3)_transparent]">
                    {visible('author') && line('author', '作者', 'mb-3 text-line font-semibold')}
                    {line('title', '標題', 'line-title text-title leading-[1.12] font-semibold tracking-[-.035em]')}
                    {visible('text') && line('text', '說明', 'mt-4 text-second leading-[1.3] font-semibold tracking-[-.02em] max-lg:text-line', { multiline: true })}

                    {fields.length > 0 && (
                        <ul className="mt-8 flex flex-wrap gap-x-14 gap-y-6">
                            {fields.map((field, index) => (
                                <li key={index} className={`group ${field.inline ? 'min-w-40 max-w-full' : 'basis-full'}`}>
                                    {(['name', 'value'] as const).map((part) => (
                                        <Line
                                            key={part}
                                            id={`field-${index}-${part}`}
                                            label={part === 'name' ? '欄位' : '內容'}
                                            value={field[part]}
                                            payload={payload}
                                            areas={areas}
                                            multiline={part === 'value'}
                                            locked={locked}
                                            className={part === 'name' ? 'text-dim' : 'text-line leading-[1.35]'}
                                            onChange={(value) => updateField(index, { [part]: value })}
                                            onFocus={(focused) => (last.current = focused)}
                                        />
                                    ))}
                                    {!locked && (
                                        <p className="mt-1 flex gap-5 text-button opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
                                            <button type="button" className="choice" aria-pressed={field.inline ?? false} onClick={() => updateField(index, { inline: !field.inline })}>並排</button>
                                            <button type="button" className="choice" onClick={() => update({ ...config, fields: fields.filter((_, at) => at !== index) })}>拿掉</button>
                                        </p>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}

                    {visible('footer') && line('footer', '頁尾', 'mt-8 text-dim')}

                    {!locked && (
                        <>
                            <div className="mt-10 flex flex-wrap items-center gap-3" role="group" aria-label="顏色">
                                {COLORS.map(({ color, name: label }) => (
                                    <button
                                        key={color}
                                        type="button"
                                        aria-label={label}
                                        aria-pressed={config.color === color}
                                        className="size-7 rounded-full aria-pressed:outline-2 aria-pressed:outline-offset-3 aria-pressed:outline-white focus-visible:rounded-full"
                                        style={{ background: hex(color) }}
                                        onClick={() => update({ ...config, color })}
                                    />
                                ))}
                                <label className="ml-2 text-dim hover:text-white">
                                    <input
                                        type="color"
                                        className="mr-3 size-7 cursor-pointer appearance-none rounded-full border-0 bg-transparent p-0 align-middle [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
                                        value={hex(config.color ?? DEFAULT_COLOR)}
                                        onChange={(event) => update({ ...config, color: parseInt(event.target.value.slice(1), 16) })}
                                    />
                                    自己選
                                </label>
                            </div>
                            <p className="mt-6 flex flex-wrap gap-x-6 gap-y-1">
                                <span className="text-dim">加上</span>
                                <button type="button" className="word" onClick={addField}>欄位</button>
                                {missing.map(({ id, name: label }) => (
                                    <button key={id} type="button" className="word" onClick={() => add(id)}>{label}</button>
                                ))}
                                {!config.timestamp && <button type="button" className="word" onClick={() => update({ ...config, timestamp: true })}>時間</button>}
                            </p>
                        </>
                    )}

                    <div className="mt-8">
                        {link('url', '標題連結')}
                        {link('image', '大圖')}
                        {link('thumbnail', '縮圖')}
                        {link('authorUrl', '作者連結')}
                        {link('authorIcon', '作者圖示')}
                        {link('footerIcon', '頁尾圖示')}
                        {config.timestamp && (
                            <Setting name="時間" action={locked ? undefined : <button type="button" className="word" onClick={() => update({ ...config, timestamp: false })}>拿掉</button>}>{() => '送出的那一刻'}</Setting>
                        )}
                        <Setting name="範本名稱">
                            {(id) => <input ref={nameField} id={id} className="entry" disabled={locked} value={name} onChange={(event) => { clear(); setName(event.target.value); }} />}
                        </Setting>
                        <Setting name="事件">
                            {(id) => <input id={id} className="entry" disabled={locked} placeholder="例如 push" value={eventType} onChange={(event) => { clear(); setEventType(event.target.value); }} />}
                        </Setting>
                        <Setting name="備註">
                            {(id) => <input id={id} className="entry" disabled={locked} value={description} onChange={(event) => { clear(); setDescription(event.target.value); }} />}
                        </Setting>
                    </div>
                </div>

                <section aria-label="收到的內容" className="flex min-h-0 flex-col">
                    <p className="mb-4 flex flex-wrap gap-x-6 gap-y-1">
                        <button type="button" className="word" onClick={() => setOpen('samples')}>換一則訊息</button>
                        <button type="button" className="word" onClick={() => setPasting(pasting === undefined ? JSON.stringify(payload, null, 2) : undefined)}>{pasting === undefined ? '貼上 JSON' : '不改了'}</button>
                    </p>
                    {pasting === undefined ? (
                        <div className="min-h-0 lg:overflow-y-auto [scrollbar-width:thin] [scrollbar-color:rgb(255_255_255/.3)_transparent]">
                            <PayloadTree payload={payload} used={used} onPick={pick} />
                        </div>
                    ) : (
                        <>
                            <textarea aria-label="JSON" spellCheck={false} autoFocus className="min-h-60 flex-1 resize-none bg-transparent font-mono text-base leading-relaxed outline-none" value={pasting} onChange={(event) => setPasting(event.target.value)} />
                            <button type="button" className="pill mt-4 self-start" onClick={applyPasted}>用這份</button>
                        </>
                    )}
                </section>
            </div>

            <div className="actions max-lg:sticky max-lg:bottom-0 max-lg:-mx-6 max-lg:bg-black max-lg:px-6 max-lg:py-4">
                {locked ? (
                    <button type="button" className="pill pill-white" disabled={busy !== undefined} onClick={() => save(true)}>另存成我的範本</button>
                ) : (
                    <>
                        <button type="button" className="pill pill-white" disabled={busy !== undefined} onClick={() => save(false)}>
                            {busy === 'save' ? '儲存中' : endpoint && !template ? '儲存並啟用' : '儲存'}
                        </button>
                        {template && <button type="button" className="pill" disabled={busy !== undefined} onClick={() => save(true)}>{endpoint ? '另存並啟用' : '另存新範本'}</button>}
                        <button type="button" className="pill" disabled={busy !== undefined} onClick={generate}>{busy === 'ai' ? 'AI 正在寫' : '讓 AI 寫'}</button>
                    </>
                )}
                <button type="button" className="pill" onClick={() => setOpen('discord')}>在 Discord 的樣子</button>
                {template && !locked && <button type="button" className="pill pill-red" onClick={() => setOpen('delete')}>刪除</button>}
                {locked && <p className="text-dim">內建範本不能改</p>}
                {note}
            </div>

            <SamplePicker
                open={open === 'samples'}
                onClose={() => setOpen(undefined)}
                endpoints={endpoints}
                templates={templates}
                first={sample?.endpointId ?? endpoint?.id}
                onPick={(log) => {
                    setPayload(bodyOf(log));
                    const event = eventOf(log);
                    if (event && !locked) setEventType(event);
                    setOpen(undefined);
                }}
            />
            <Dialog open={open === 'discord'} onClose={() => setOpen(undefined)} label="在 Discord 的樣子">
                <div className="screen">
                    <span />
                    <div className="grid place-items-center"><EmbedPreview message={messageFrom(config, payload)} timestamp={config.timestamp ?? false} /></div>
                    <div className="actions"><button type="button" className="pill" data-first onClick={() => setOpen(undefined)}>關閉</button></div>
                </div>
            </Dialog>
            <Ask open={open === 'delete'} question={`刪除範本「${template?.name ?? ''}」？用它的端點會改成原樣轉送。`} yes="刪除" onYes={remove} onClose={() => setOpen(undefined)} />
        </main>
    );
}

'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { changePassword } from '@/lib/api';
import { fetchGeminiModels, fetchOpenAIModels, type ModelInfo } from '@/lib/ai-models';
import { useAuth } from '@/lib/auth-context';
import { hookUrl } from '@/lib/browser';
import { reason } from '@/lib/words';
import { Choice, CopyButton, Secret, Setting, Top, useNote } from '@/components/ui';

type Provider = 'openai' | 'gemini';

const PROVIDERS: Array<{ value: Provider; name: string }> = [
    { value: 'openai', name: 'OpenAI 相容' },
    { value: 'gemini', name: 'Google Gemini' },
];

const DEFAULTS = {
    openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
    gemini: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta', model: 'gemini-1.5-flash' },
};

function Section({ name, children }: { name: string; children: ReactNode }) {
    return (
        <section className="grid gap-x-16 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
            <h2 className="text-title leading-[1.1] tracking-[-.035em]">{name}</h2>
            <div className="lg:pt-3">{children}</div>
        </section>
    );
}

export default function SettingsPage() {
    const { logout } = useAuth();
    return (
        <main className="screen">
            <Top />
            <div className="grid content-start gap-20 py-16">
                <AiSettings />
                <Password />
                <Section name="接收網址">
                    <p className="flex flex-wrap items-baseline gap-x-6 gap-y-2 text-line wrap-anywhere">
                        <span>{hookUrl('')}<wbr /><span className="inline-block text-dim">網址名稱</span></span>
                        <CopyButton text={window.location.origin} className="word text-base">複製主機網址</CopyButton>
                    </p>
                </Section>
            </div>
            <div className="actions">
                <button type="button" className="pill" onClick={logout}>登出</button>
            </div>
        </main>
    );
}

/** The key stays in this browser. */
function AiSettings() {
    const [provider, setProvider] = useState<Provider>(() => (localStorage.getItem('ai_provider') === 'gemini' ? 'gemini' : 'openai'));
    const [apiKey, setApiKey] = useState(() => localStorage.getItem('ai_api_key') ?? '');
    const [baseUrl, setBaseUrl] = useState(() => localStorage.getItem('ai_base_url') ?? '');
    const [model, setModel] = useState(() => localStorage.getItem('ai_model') ?? '');
    const [models, setModels] = useState<ModelInfo[]>([]);
    const [looking, setLooking] = useState(false);
    const { note, done, fail, clear } = useNote();

    const look = useCallback(async () => {
        const found = await (provider === 'gemini' ? fetchGeminiModels : fetchOpenAIModels)(apiKey, baseUrl || undefined);
        setModels(found);
        return found.length;
    }, [provider, apiKey, baseUrl]);

    // The list of models follows the key, once typing has paused.
    useEffect(() => {
        const timer = setTimeout(() => (apiKey ? void look() : setModels([])), 500);
        return () => clearTimeout(timer);
    }, [apiKey, look]);

    async function lookNow() {
        setLooking(true);
        clear();
        const count = await look();
        setLooking(false);
        if (count > 0) done(`找到 ${count} 個模型`);
        else fail('沒有找到模型，看看金鑰和網址對不對');
    }

    function save() {
        localStorage.setItem('ai_provider', provider);
        localStorage.setItem('ai_api_key', apiKey);
        localStorage.setItem('ai_base_url', baseUrl);
        localStorage.setItem('ai_model', model);
        done('已儲存在這個瀏覽器');
    }

    const known = models.some((candidate) => candidate.id === model);

    return (
        <Section name="AI">
            <Choice label="AI 服務" className="mb-4 text-line" options={PROVIDERS} value={provider} onChange={(value) => { clear(); setModels([]); setProvider(value); }} />
            <Setting name="金鑰">{(id) => <Secret id={id} value={apiKey} onChange={setApiKey} />}</Setting>
            <Setting name="網址">
                {(id) => <input id={id} type="url" className="entry" placeholder={DEFAULTS[provider].baseUrl} value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} />}
            </Setting>
            <Setting
                name="模型"
                action={models.length > 0
                    ? <button type="button" className="word" onClick={() => { setModels([]); setModel(''); }}>自己打</button>
                    : apiKey && <button type="button" className="word" disabled={looking} onClick={lookNow}>{looking ? '找模型中' : '找模型'}</button>}
            >
                {(id) => (models.length > 0 ? (
                    <select id={id} className="entry" value={model} onChange={(event) => setModel(event.target.value)}>
                        <option value="">預設，{DEFAULTS[provider].model}</option>
                        {model && !known && <option value={model}>{model}</option>}
                        {models.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name}</option>)}
                    </select>
                ) : (
                    <input id={id} className="entry" placeholder={DEFAULTS[provider].model} value={model} onChange={(event) => setModel(event.target.value)} />
                ))}
            </Setting>
            <div className="actions mt-6">
                <button type="button" className="pill pill-white" onClick={save}>儲存</button>
                {note}
            </div>
        </Section>
    );
}

function Password() {
    const [current, setCurrent] = useState('');
    const [next, setNext] = useState('');
    const [again, setAgain] = useState('');
    const [saving, setSaving] = useState(false);
    const { note, done, fail, clear } = useNote();

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        if (next.length < 6) return fail('新密碼至少要 6 個字');
        if (next !== again) return fail('兩次打的新密碼不一樣');
        setSaving(true);
        clear();
        const res = await changePassword(current, next);
        setSaving(false);
        if (!res.success) return fail(`沒有換：${reason(res.error)}`);
        setCurrent('');
        setNext('');
        setAgain('');
        done('密碼換好了');
    }

    const field = (name: string, autoComplete: string, value: string, onChange: (value: string) => void) => (
        <Setting name={name}>
            {(id) => <input id={id} required type="password" autoComplete={autoComplete} className="entry" value={value} onChange={(event) => { clear(); onChange(event.target.value); }} />}
        </Setting>
    );

    return (
        <Section name="密碼">
            <form onSubmit={submit}>
                {field('目前的密碼', 'current-password', current, setCurrent)}
                {field('新密碼', 'new-password', next, setNext)}
                {field('再打一次', 'new-password', again, setAgain)}
                <div className="actions mt-6">
                    <button type="submit" className="pill" disabled={saving}>換密碼</button>
                    {note}
                </div>
            </form>
        </Section>
    );
}

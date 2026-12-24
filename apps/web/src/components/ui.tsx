'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { copy, hookUrl } from '@/lib/browser';

const PAGES = [
    { href: '/endpoints', name: '端點' },
    { href: '/templates', name: '範本' },
    { href: '/logs', name: '紀錄' },
    { href: '/settings', name: '設定' },
];

/** The line at the top: where you are, and the way to everything else. */
export function Top({ children }: { children?: ReactNode }) {
    const pathname = usePathname();
    return (
        <header className="flex min-h-11 flex-wrap-reverse items-center justify-between gap-x-6 gap-y-4 max-[899px]:mb-7">
            <div className="flex min-w-0 flex-1 items-baseline gap-4 max-[899px]:basis-full">
                {children ?? <Link href="/" className="word">最新訊息</Link>}
            </div>
            <nav className="flex gap-3 max-[899px]:gap-2">
                {PAGES.map(({ href, name }) => (
                    <Link key={href} href={href} className="pill max-[899px]:px-4" aria-current={pathname.startsWith(href) ? 'page' : undefined}>
                        {name}
                    </Link>
                ))}
            </nav>
        </header>
    );
}

/** What just happened, next to the button that did it. Good news leaves by itself. */
export function useNote() {
    const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null);
    useEffect(() => {
        if (!note || note.bad) return;
        const timer = setTimeout(() => setNote(null), 4000);
        return () => clearTimeout(timer);
    }, [note]);
    return {
        note: (
            <p role="status" className={note?.bad ? 'text-red' : ''}>
                {note?.text}
            </p>
        ),
        done: (text: string) => setNote({ text, bad: false }),
        fail: (text: string) => setNote({ text, bad: true }),
        clear: () => setNote(null),
    };
}

/** Copies, and says so on the button itself. */
export function CopyButton({ text, children, className = 'pill' }: { text: string; children: ReactNode; className?: string }) {
    const [copied, setCopied] = useState(false);
    useEffect(() => {
        if (!copied) return;
        const timer = setTimeout(() => setCopied(false), 1600);
        return () => clearTimeout(timer);
    }, [copied]);
    return (
        <button type="button" className={className} onClick={async () => setCopied(await copy(text))}>
            <span className="grid" aria-live="polite">
                <span className={`col-start-1 row-start-1 ${copied ? 'invisible' : ''}`}>{children}</span>
                <span className={`col-start-1 row-start-1 ${copied ? '' : 'invisible'}`}>已複製</span>
            </span>
        </button>
    );
}

/** Where an endpoint listens. Breaks before its name, not inside it. */
export function Address({ slug }: { slug: string }) {
    const host = hookUrl(slug).slice(0, -`/hook/${slug}`.length);
    return <span className="break-words">{host}<wbr />/hook/<span className="inline-block max-w-full">{slug}</span></span>;
}

/** One choice out of a few words. */
export function Choice<T extends string>({ label, options, value, onChange, className = '' }: {
    label: string;
    options: Array<{ value: T; name: string }>;
    value: T;
    onChange: (value: T) => void;
    className?: string;
}) {
    const group = useRef<HTMLDivElement>(null);
    const move = (event: React.KeyboardEvent) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const next = (options.findIndex((option) => option.value === value) + step + options.length) % options.length;
        onChange(options[next].value);
        group.current?.querySelectorAll('button')[next]?.focus();
    };
    return (
        <div ref={group} role="radiogroup" aria-label={label} className={`flex flex-wrap gap-x-7 gap-y-2 ${className}`} onKeyDown={move}>
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    role="radio"
                    className="choice"
                    aria-checked={option.value === value}
                    tabIndex={option.value === value ? 0 : -1}
                    onClick={() => onChange(option.value)}
                >
                    {option.name}
                </button>
            ))}
        </div>
    );
}

/** A name on the left, its value on the right. */
export function Setting({ name, action, children }: { name: string; action?: ReactNode; children: (id: string) => ReactNode }) {
    const id = useId();
    return (
        <div className="setting">
            <label htmlFor={id}>{name}</label>
            <div className="min-w-0 text-line">{children(id)}</div>
            {action && <div className="min-w-0">{action}</div>}
        </div>
    );
}

/** A password-like value with a word to look at it. */
export function Secret({ id, value, onChange, placeholder }: { id: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
    const [shown, setShown] = useState(false);
    return (
        <div className="flex items-baseline gap-5">
            <input
                id={id}
                className="entry"
                type={shown ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                placeholder={placeholder}
                value={value}
                onChange={(event) => onChange(event.target.value)}
            />
            {value && (
                <button type="button" className="word text-base" onClick={() => setShown(!shown)}>
                    {shown ? '隱藏' : '顯示'}
                </button>
            )}
        </div>
    );
}

/** A dialog that takes the whole screen. */
export function Dialog({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
    const ref = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (open && !dialog.open) {
            dialog.showModal();
            dialog.querySelector<HTMLElement>('[data-first]')?.focus();
        }
        if (!open && dialog.open) dialog.close();
    }, [open]);
    return (
        <dialog ref={ref} aria-label={label} onClose={onClose}>
            {open && children}
        </dialog>
    );
}

/** A question before something is gone for good. */
export function Ask({ open, question, yes, onYes, onClose }: { open: boolean; question: string; yes: string; onYes: () => void; onClose: () => void }) {
    return (
        <Dialog open={open} onClose={onClose} label={question}>
            <div className="screen">
                <span />
                <p className="max-w-[14em] self-center break-keep wrap-anywhere text-title font-semibold leading-tight tracking-[-.03em]">{question}</p>
                <div className="actions">
                    <button
                        type="button"
                        className="pill pill-red h-12 px-7 text-base"
                        onClick={() => {
                            onClose();
                            onYes();
                        }}
                    >
                        {yes}
                    </button>
                    <button type="button" className="pill" data-first onClick={onClose}>取消</button>
                </div>
            </div>
        </Dialog>
    );
}

/** Nothing to show but a sentence. */
export function Sentence({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
    return (
        <>
            <h1 className="max-w-[9em] self-center break-keep wrap-anywhere text-huge leading-[1.12] tracking-[-.035em]">{children}</h1>
            <div className="actions">{actions}</div>
        </>
    );
}

export function Loading() {
    return <p role="status" className="late text-dim">載入中</p>;
}

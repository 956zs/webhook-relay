'use client';

import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { onBlack } from '@/lib/color';
import { plain, type Message, type Part } from '@/lib/embed';

/** The title and the words under it, in px on a screen 1440 wide. */
const SIZES = [[176, 54], [144, 54], [120, 44], [100, 40], [84, 33], [72, 33], [62, 28], [54, 24], [48, 22], [42, 20], [36, 20]];

/** Whether a word such as `harbor-api` stands on two lines: the browser may break it at its hyphen. */
function splitWord(title: HTMLElement): boolean {
    const texts = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (texts.nextNode()) {
        const text = texts.currentNode as Text;
        for (const word of text.data.matchAll(/[!-~]+/g)) {
            range.setStart(text, word.index);
            range.setEnd(text, word.index + word[0].length);
            if (range.getClientRects().length > 1) return true;
        }
    }
    return false;
}

/** Takes the largest size at which everything is in view and returns it, or 0 when none is small enough. */
function grow(box: HTMLElement, breaks: 'whole' | 'anywhere'): number {
    const scale = Math.min(1.8, Math.max(1, window.innerWidth / 1440));
    const first = box.firstElementChild as HTMLElement;
    const last = box.lastElementChild as HTMLElement;
    box.dataset.break = breaks;
    delete box.dataset.scroll;
    for (const [giant, second] of SIZES) {
        box.style.setProperty('--giant', `${giant * scale}px`);
        box.style.setProperty('--second', `${second * scale}px`);
        const height = last.offsetTop + last.offsetHeight - first.offsetTop;
        if (height > box.clientHeight || box.scrollWidth > box.clientWidth + 1) continue;
        if (breaks === 'anywhere' || !splitWord(box.querySelector('h1') as HTMLElement)) return giant;
    }
    return 0;
}

/** Words stay in one piece, unless that makes the title less than half as large. */
function fit(box: HTMLElement) {
    const whole = grow(box, 'whole');
    const broken = grow(box, 'anywhere');
    if (whole > 0 && whole * 2 >= broken) grow(box, 'whole');
    else if (broken === 0) box.dataset.scroll = '';
}

/** Text with the webhook's values in the message's colour. A single value also names its place in the payload. */
export function Words({ parts, label = false, open = false }: { parts: Part[]; label?: boolean; open?: boolean }) {
    const named = label && parts.filter((part) => part.path && part.text).length === 1;
    return parts.map((part, index) => {
        if (part.missing) return open ? <span key={index} className="value opacity-60">{`{{${part.path}}}`}</span> : null;
        if (!part.path) return <span key={index}>{part.text}</span>;
        if (!named) return <span key={index} className="value">{part.text}</span>;
        return (
            <span key={index} className="labelled">
                <span className="value">{part.text}</span>
                <span className="path">{part.path}</span>
            </span>
        );
    });
}

/** A picture out of a payload: shown at its own size at most, and gone when it cannot be loaded. */
export function Picture({ src, className }: { src: string; className?: string }) {
    return (
        // Any host can stand in a payload, so the optimizer (which needs a list of hosts) is not an option.
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} src={src} alt="" referrerPolicy="no-referrer" className={className} onError={(event) => (event.currentTarget.hidden = true)} />
    );
}

/** The message, as large as the screen lets it be. `id` changes when another message takes the screen. */
export function BigMessage({ message, id, arrives }: { message: Message; id: string; arrives: boolean }) {
    const box = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const element = box.current;
        if (!element) return;
        const watcher = new ResizeObserver(() => fit(element));
        watcher.observe(element);
        void document.fonts.ready.then(() => fit(element));
        return () => watcher.disconnect();
    }, [id, message]);

    const title = plain(message.title).trim() ? message.title : message.text;
    const text = title === message.title ? message.text : [];
    const words = <Words parts={title} label />;
    const picture = message.image ?? message.thumbnail;

    return (
        <div className="grid min-h-0 grid-cols-[minmax(0,1fr)_auto] gap-14 py-4 max-[899px]:grid-cols-1 max-[899px]:grid-rows-[minmax(0,1fr)_auto] max-[899px]:gap-5 max-[899px]:py-2">
            <div key={id} ref={box} className={`message ${arrives ? 'arrives' : ''}`} style={{ '--color': onBlack(message.color) } as CSSProperties}>
                {plain(message.author).trim() && (
                    <p className="mb-4 flex items-center gap-3 text-line font-semibold">
                        {message.authorIcon && <Picture src={message.authorIcon} className="size-9 rounded-full object-cover" />}
                        <span><Words parts={message.author} /></span>
                    </p>
                )}
                <h1 className="message-title">
                    {message.url ? <a href={message.url} target="_blank" rel="noopener noreferrer">{words}</a> : words}
                </h1>
                {text.length > 0 && <p className="message-text"><Words parts={text} label /></p>}
                {message.fields.length > 0 && (
                    <dl className="message-fields">
                        {message.fields.map((field, index) => (
                            <div key={index} className={field.inline ? '' : 'wide'}>
                                <dt><Words parts={field.name} /></dt>
                                <dd><Words parts={field.value} /></dd>
                            </div>
                        ))}
                    </dl>
                )}
                {plain(message.footer).trim() && (
                    <p className="mt-8 flex items-center gap-3 text-dim">
                        {message.footerIcon && <Picture src={message.footerIcon} className="size-6 rounded-full object-cover" />}
                        <span><Words parts={message.footer} /></span>
                    </p>
                )}
            </div>
            {picture && (
                <Picture key={picture} src={picture} className="max-h-[62dvh] max-w-[38vw] self-center object-contain max-[899px]:max-h-[24dvh] max-[899px]:max-w-full max-[899px]:justify-self-start" />
            )}
        </div>
    );
}

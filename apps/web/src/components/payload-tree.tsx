'use client';

import { useState } from 'react';

interface NodeProps {
    name: string;
    value: unknown;
    path: string;
    level: number;
    used: Set<string>;
    onPick: (path: string) => void;
}

function shown(value: unknown): string {
    if (typeof value === 'string') return value || '空的';
    return String(value);
}

function Node({ name, value, path, level, used, onPick }: NodeProps) {
    const [open, setOpen] = useState(level < 2);
    const indent = { paddingLeft: `${level * 20}px` };

    if (value === null || typeof value !== 'object') {
        return (
            <li>
                <button type="button" style={indent} title={path} onClick={() => onPick(path)}>
                    <span className="key">{name}</span>
                    <span className={`leaf ${used.has(path) ? 'value' : ''}`}>{shown(value)}</span>
                </button>
            </li>
        );
    }

    const entries = Object.entries(value);
    return (
        <li>
            <button type="button" style={indent} aria-expanded={open} onClick={() => setOpen(!open)}>
                <span className="key">{name}</span>
                {!open && <span className="key">{entries.length === 0 ? '空的' : `${entries.length} 個`}</span>}
            </button>
            {open && (
                <ul>
                    {entries.map(([key, child]) => (
                        <Node key={key} name={key} value={child} path={`${path}.${key}`} level={level + 1} used={used} onPick={onPick} />
                    ))}
                </ul>
            )}
        </li>
    );
}

/** Everything the webhook brought. The values the template uses have the message's colour; a click puts one in. */
export function PayloadTree({ payload, used, onPick }: { payload: Record<string, unknown>; used: Set<string>; onPick: (path: string) => void }) {
    return (
        <ul className="tree">
            {Object.entries(payload).map(([key, value]) => (
                <Node key={key} name={key} value={value} path={key} level={0} used={used} onPick={onPick} />
            ))}
        </ul>
    );
}

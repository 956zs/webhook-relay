'use client';

import { useState } from 'react';

interface JsonTreeViewerProps {
    data: Record<string, unknown>;
    onPropertyClick: (path: string) => void;
    parentPath?: string;
}

export function JsonTreeViewer({ data, onPropertyClick, parentPath = '' }: JsonTreeViewerProps) {
    return (
        <div className="font-mono text-sm space-y-1">
            {Object.entries(data).map(([key, value]) => (
                <JsonNode
                    key={key}
                    nodeKey={key}
                    value={value}
                    path={parentPath ? `${parentPath}.${key}` : key}
                    onPropertyClick={onPropertyClick}
                />
            ))}
        </div>
    );
}

interface JsonNodeProps {
    nodeKey: string;
    value: unknown;
    path: string;
    onPropertyClick: (path: string) => void;
    level?: number;
}

function JsonNode({ nodeKey, value, path, onPropertyClick, level = 0 }: JsonNodeProps) {
    const [isExpanded, setIsExpanded] = useState(level < 2);
    const isObject = value !== null && typeof value === 'object';
    const isArray = Array.isArray(value);

    const handleClick = () => {
        if (!isObject) {
            onPropertyClick(path);
        }
    };

    const toggleExpand = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsExpanded(!isExpanded);
    };

    const getValueColor = () => {
        if (typeof value === 'string') return 'text-green-400';
        if (typeof value === 'number') return 'text-orange-400';
        if (typeof value === 'boolean') return 'text-blue-400';
        if (value === null) return 'text-slate-500';
        return 'text-slate-300';
    };

    const formatValue = () => {
        if (typeof value === 'string') return `"${value.length > 50 ? value.slice(0, 47) + '...' : value}"`;
        if (value === null) return 'null';
        if (typeof value === 'boolean') return value ? 'true' : 'false';
        return String(value);
    };

    return (
        <div style={{ marginLeft: level * 16 }}>
            <div
                className={`flex items-center gap-1 py-0.5 px-1 rounded cursor-pointer hover:bg-slate-700/50 group ${!isObject ? 'hover:ring-1 hover:ring-purple-500/50' : ''
                    }`}
                onClick={handleClick}
            >
                {isObject && (
                    <button
                        onClick={toggleExpand}
                        className="w-4 h-4 flex items-center justify-center text-slate-500 hover:text-white"
                    >
                        {isExpanded ? '▼' : '▶'}
                    </button>
                )}
                {!isObject && <span className="w-4" />}

                <span className="text-purple-300">{nodeKey}</span>
                <span className="text-slate-500">:</span>

                {isObject ? (
                    <span className="text-slate-500">
                        {isArray ? `[${(value as unknown[]).length}]` : `{${Object.keys(value).length}}`}
                    </span>
                ) : (
                    <span className={getValueColor()}>{formatValue()}</span>
                )}

                {!isObject && (
                    <span className="opacity-0 group-hover:opacity-100 ml-2 text-xs text-purple-400 bg-purple-500/20 px-1.5 py-0.5 rounded">
                        {`{{${path}}}`}
                    </span>
                )}
            </div>

            {isObject && isExpanded && (
                <div>
                    {Object.entries(value as Record<string, unknown>).map(([childKey, childValue]) => (
                        <JsonNode
                            key={childKey}
                            nodeKey={isArray ? `[${childKey}]` : childKey}
                            value={childValue}
                            path={isArray ? `${path}[${childKey}]` : `${path}.${childKey}`}
                            onPropertyClick={onPropertyClick}
                            level={level + 1}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

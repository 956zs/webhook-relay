import { describe, expect, test } from 'bun:test';
import { contrastOnBlack, hex, onBlack } from './color';
import { insertVariable, longestWord, messageFrom, partsOf, plain, readConfig, tidyConfig, usedPaths, valueAt, webUrl } from './embed';

const payload = { service: { name: 'harbor-api' }, commits: [{ message: '修好登入' }], count: 0, ok: false, none: null };

describe('longestWord', () => {
    test('counts the piece no line may break in', () => {
        expect(longestWord('{{repository.full_name}} 有新的程式碼')).toBe(24);
        expect(longestWord('a bcd ef')).toBe(3);
    });
    test('is 1 for nothing and for text that breaks anywhere', () => {
        expect(longestWord('')).toBe(1);
        expect(longestWord('部署失敗')).toBe(1);
    });
});

describe('valueAt', () => {
    test('reads nested values and list items, in both spellings', () => {
        expect(valueAt(payload, 'service.name')).toBe('harbor-api');
        expect(valueAt(payload, 'commits[0].message')).toBe('修好登入');
        expect(valueAt(payload, 'commits.0.message')).toBe('修好登入');
    });
    test('is undefined where there is nothing', () => {
        expect(valueAt(payload, 'service.name.first')).toBeUndefined();
        expect(valueAt(payload, 'none.a')).toBeUndefined();
        expect(valueAt(undefined, 'a')).toBeUndefined();
        expect(valueAt(payload, '')).toBeUndefined();
    });
});

describe('partsOf', () => {
    test('tells written words from values', () => {
        expect(partsOf('{{ service.name }} 部署失敗', payload)).toEqual([{ text: 'harbor-api', path: 'service.name' }, { text: ' 部署失敗' }]);
    });
    test('keeps values that are 0, false or null, as the relay does', () => {
        expect(plain(partsOf('{{count}} {{ok}} {{none}}', payload))).toBe('0 false null');
    });
    test('marks a value the payload does not have', () => {
        expect(partsOf('a{{gone}}', payload)).toEqual([{ text: 'a' }, { text: '', path: 'gone', missing: true }]);
    });
    test('is empty for no template', () => {
        expect(partsOf(undefined, payload)).toEqual([]);
        expect(partsOf('', payload)).toEqual([]);
    });
});

describe('webUrl', () => {
    test('lets only web addresses through', () => {
        expect(webUrl('https://example.com/a')).toBe('https://example.com/a');
        expect(webUrl('javascript:alert(1)')).toBeUndefined();
        expect(webUrl('data:text/html,x')).toBeUndefined();
        expect(webUrl('/a')).toBeUndefined();
        expect(webUrl(undefined)).toBeUndefined();
    });
    test('also when the address comes out of a payload', () => {
        expect(messageFrom({ title: 'a', url: '{{link}}' }, { link: 'javascript:alert(1)' }).url).toBeUndefined();
        expect(messageFrom({ title: 'a', image: { url: '{{pic}}' } }, { pic: 'https://example.com/p.png' }).image).toBe('https://example.com/p.png');
    });
});

test('messageFrom fills every line and keeps the fields in order', () => {
    const message = messageFrom({ author: { name: 'a' }, footer: { text: 'f' }, description: '{{count}}', fields: [{ name: 'x', value: '{{ok}}', inline: true }, { name: 'y', value: '' }] }, payload);
    expect(message.title).toEqual([]);
    expect(plain(message.author) + plain(message.text) + plain(message.footer)).toBe('a0f');
    expect(message.fields.map((field) => [plain(field.name), plain(field.value), field.inline])).toEqual([['x', 'false', true], ['y', '', false]]);
});

test('usedPaths finds paths in every line, written like the tree writes them', () => {
    const config = { title: '{{a}} {{ b.c }}', fields: [{ name: '{{d[0].e}}', value: '' }], author: { iconUrl: '{{f}}' } };
    expect([...usedPaths(config)].sort()).toEqual(['a', 'b.c', 'd.0.e', 'f']);
    expect(usedPaths({}).size).toBe(0);
});

test('insertVariable goes to the caret and replaces the selection', () => {
    expect(insertVariable('ab', 1, 1, 'x')).toEqual({ line: 'a{{x}}b', caret: 6 });
    expect(insertVariable('ab', 0, 2, 'x.y')).toEqual({ line: '{{x.y}}', caret: 7 });
    expect(insertVariable('', 0, 0, 'x')).toEqual({ line: '{{x}}', caret: 5 });
});

test('readConfig never throws', () => {
    expect(readConfig('{"title":"a"}')).toEqual({ title: 'a' });
    for (const broken of [undefined, '', '{', 'null', '[]', '3']) expect(readConfig(broken)).toEqual({});
});

test('tidyConfig leaves out empty lines and keeps the rest', () => {
    expect(tidyConfig({ title: ' ', description: '', color: 0, footer: { text: '', iconUrl: 'x' }, author: { name: 'a', url: '' }, image: { url: '' }, fields: [{ name: '', value: '' }], timestamp: false }))
        .toEqual({ color: 0, author: { name: 'a' } });
    const full = { title: 't', url: 'u', timestamp: true, thumbnail: { url: 'v' }, footer: { text: 'f', iconUrl: 'i' }, fields: [{ name: 'n', value: '', inline: true }] };
    expect(tidyConfig(full)).toEqual(full);
});

describe('onBlack', () => {
    test('keeps a colour that can be read', () => {
        expect(onBlack(0xff6a55)).toBe('#ff6a55');
        expect(onBlack(0xffff00)).toBe('#ffff00');
    });
    test('lifts dark colours to 4.5 : 1', () => {
        for (const color of [0x000001, 0x0000ff, 0x206694, 0x992d22, 0x2c2f33]) {
            const lifted = parseInt(onBlack(color).slice(1), 16);
            expect(contrastOnBlack(lifted)).toBeGreaterThanOrEqual(4.5);
        }
    });
    test('has a colour for no colour and for nonsense', () => {
        for (const none of [undefined, 0, -1, 1.5, NaN, 0x1000000]) expect(onBlack(none)).toBe('#58b9ff');
    });
    test('contrast runs from 1 to 21', () => {
        expect(contrastOnBlack(0)).toBeCloseTo(1);
        expect(contrastOnBlack(0xffffff)).toBeCloseTo(21);
        expect(hex(0xff)).toBe('#0000ff');
    });
});

import { describe, expect, test } from 'bun:test';
import type { Endpoint, Log, Template } from './api';
import { plain } from './embed';
import { bodyOf, eventOf, firstText, headline, matched, readEvents, received, routedEvent, sampleFor, templateFor } from './received';
import { reason, when } from './words';

const template = (id: string, title: string): Template => ({ id, name: id, description: '', embedConfig: JSON.stringify({ title, color: 1 }), isBuiltin: false, createdAt: '' });
const templates = [template('deploy', '{{service}} 部署失敗'), template('post', '新文章：{{title}}')];

const endpoint = (changes: Partial<Endpoint> = {}): Endpoint => ({
    id: 'e', name: '部署通知', slug: 'deploy', discordWebhookUrl: '', templateId: 'deploy', secretToken: null, isActive: true, captureMode: false,
    capturedPayload: null, eventTemplates: null, ignoredEvents: null, createdAt: '', updatedAt: '', ...changes,
});

const log = (changes: Partial<Log> = {}): Log => ({
    id: 'l', endpointId: 'e', requestBody: '{"service":"harbor-api"}', requestHeaders: null,
    transformedPayload: '{"embeds":[{"title":"harbor-api 部署失敗","color":5}]}', status: 'success', errorMessage: null, responseStatus: 204, createdAt: '', ...changes,
});

const withEvent = (name: string, value: string) => JSON.stringify({ [name]: value });

describe('received', () => {
    test('a sent message knows which words came from the webhook', () => {
        const { message, fate } = received(log(), endpoint(), templates);
        expect(fate).toBe('sent');
        expect(message.title).toEqual([{ text: 'harbor-api', path: 'service' }, { text: ' 部署失敗' }]);
        expect(message.color).toBe(5);
    });
    test('a message sent with an older template stands as it was sent', () => {
        const sent = log({ transformedPayload: '{"embeds":[{"title":"harbor-api 壞了"}]}' });
        expect(received(sent, endpoint(), templates).message.title).toEqual([{ text: 'harbor-api 壞了' }]);
    });
    test('a message without a template is all from the webhook', () => {
        const body = '{"embeds":[{"title":"嗨"}]}';
        const { message } = received(log({ requestBody: body, transformedPayload: body }), endpoint({ templateId: null }), templates);
        expect(message.title).toEqual([{ text: '嗨', path: 'embeds.0.title' }]);
        const content = '{"content":"早安"}';
        expect(received(log({ requestBody: content, transformedPayload: content }), endpoint({ templateId: null }), templates).message.title).toEqual([{ text: '早安', path: 'content' }]);
    });
    test('one that failed before it was sent is made from the template', () => {
        const { message, fate, error } = received(log({ status: 'failed', transformedPayload: null, errorMessage: 'x' }), endpoint(), templates);
        expect([plain(message.title), fate, error]).toEqual(['harbor-api 部署失敗', 'failed', 'x']);
    });
    test('kept requests wait for a template, or are only kept', () => {
        const kept = log({ status: 'captured', transformedPayload: null });
        expect(received(kept, endpoint({ templateId: null }), templates).fate).toBe('waiting');
        expect(received(kept, endpoint(), templates).fate).toBe('kept');
    });
    test('broken entries still show something', () => {
        const { message } = received(log({ requestBody: '{', transformedPayload: 'x' }), undefined, []);
        expect(message.title).toEqual([]);
        expect(plain(headline(received(log({ requestBody: '"hallo"', transformedPayload: null }), undefined, []).message))).toBe('hallo');
    });
});

describe('templateFor', () => {
    test('takes the event’s own template, else the endpoint’s', () => {
        const routed = endpoint({ eventTemplates: '{"POST_CREATE":"post"}' });
        expect(templateFor(log({ requestHeaders: withEvent('x-webhook-event', 'POST_CREATE') }), routed, templates)?.id).toBe('post');
        expect(templateFor(log({ requestHeaders: withEvent('x-webhook-event', 'OTHER') }), routed, templates)?.id).toBe('deploy');
        expect(templateFor(log(), endpoint({ templateId: 'gone' }), templates)).toBeUndefined();
        expect(templateFor(log(), undefined, templates)).toBeUndefined();
    });
    test('routes by X-Webhook-Event only, and shows GitHub’s too', () => {
        const github = log({ requestHeaders: withEvent('X-GitHub-Event', 'push') });
        expect(routedEvent(github)).toBeUndefined();
        expect(eventOf(github)).toBe('push');
        expect(eventOf(log({ requestHeaders: '{' }))).toBeUndefined();
    });
});

test('readEvents ignores what is not a route', () => {
    expect(readEvents(endpoint({ eventTemplates: '{"a":"b","c":1}', ignoredEvents: '["x",2]' }))).toEqual({ templates: { a: 'b' }, ignored: ['x'] });
    expect(readEvents(endpoint({ eventTemplates: '[', ignoredEvents: '{}' }))).toEqual({ templates: {}, ignored: [] });
});

test('matched drops empty pieces', () => {
    expect(matched('a', 'a{{gone}}', {})).toEqual([{ text: 'a' }]);
    expect(matched('', 'a', {})).toEqual([]);
});

test('firstText prefers a title and finds deep text', () => {
    expect(firstText({ id: 'x', title: '標題' })).toEqual([{ text: '標題', path: 'title' }]);
    expect(firstText({ a: 1, b: [{ c: '深' }] })).toEqual([{ text: '深', path: 'b.0.c' }]);
    expect(firstText({ a: 1 })).toEqual([]);
    expect(firstText(null)).toEqual([]);
});

test('bodyOf always gives an object', () => {
    expect(bodyOf(log({ requestBody: '[1]' }))).toEqual({ body: [1] });
    expect(bodyOf(log({ requestBody: '{' }))).toEqual({ body: undefined });
});

test('sampleFor finds a request that used the template', () => {
    const logs = [log({ id: '1', endpointId: 'other' }), log({ id: '2' })];
    const endpoints = [endpoint(), endpoint({ id: 'other', templateId: 'post' })];
    expect(sampleFor(templates[0], logs, endpoints, templates)?.id).toBe('2');
    expect(sampleFor(template('new', ''), logs, endpoints, templates)?.id).toBe('1');
    expect(sampleFor(undefined, [], [], [])).toBeUndefined();
});

describe('reason', () => {
    test('says known errors in the page’s language', () => {
        expect(reason('{"message": "Unknown Webhook", "code": 10015}')).toBe('Discord 上的 webhook 已經刪除了');
        expect(reason('Invalid secret token')).toBe('密鑰不對');
        expect(reason('unreachable')).toBe('連不到伺服器');
        expect(reason('{"embeds": ["0"]}')).toBe('嵌入訊息的內容不合 Discord 的規則');
    });
    test('passes others on, but no pages of text', () => {
        expect(reason('{"message":"Something new"}')).toBe('Something new');
        expect(reason('x'.repeat(500)).length).toBe(160);
        expect(reason('<html>')).toBe('沒有成功');
        expect(reason(undefined, '不行')).toBe('不行');
    });
});

test('when gets shorter the nearer it is', () => {
    const now = new Date(2026, 11, 24, 14, 30);
    const at = (...parts: [number, number, number, number, number]) => when(new Date(...parts), now);
    expect(at(2026, 11, 24, 14, 30)).toBe('剛剛');
    expect(at(2026, 11, 24, 14, 25)).toBe('5 分鐘前');
    expect(at(2026, 11, 24, 9, 5)).toBe('09:05');
    expect(at(2026, 11, 23, 23, 59)).toBe('昨天 23:59');
    expect(at(2026, 10, 3, 8, 0)).toBe('11/3 08:00');
    expect(at(2025, 11, 3, 8, 0)).toBe('2025/12/3');
    expect(when('nonsense', now)).toBe('');
});

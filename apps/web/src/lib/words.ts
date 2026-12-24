// Sentences for what the API and Discord answer, and for points in time.

const KNOWN: Array<[RegExp, string]> = [
    [/^unreachable$/, '連不到伺服器'],
    [/^not authenticated$/i, '登入過期了，請重新登入'],
    [/^invalid password$/i, '密碼不對'],
    [/^current password is incorrect$/i, '目前的密碼不對'],
    [/^endpoint not found$/i, '找不到這個端點'],
    [/^endpoint is disabled$/i, '這個端點停用了'],
    [/^invalid secret token$/i, '密鑰不對'],
    [/^template not found$/i, '找不到這個範本'],
    [/^log not found$/i, '這則紀錄已經刪除了'],
    [/^cannot (edit|delete) built-in templates$/i, '內建範本不能改'],
    [/unique constraint failed: endpoints\.slug/i, '這個網址名稱已經用過了'],
    [/^cannot send an empty message$/i, '訊息是空的'],
    [/^invalid webhook token$/i, 'Discord 的 webhook 網址不對'],
    [/^unknown webhook$/i, 'Discord 上的 webhook 已經刪除了'],
    [/rate limited/i, 'Discord 說太快了，等一下再傳'],
    [/unable to connect|failed to fetch|network|econnrefused|enotfound|fetch failed/i, '連不上對方'],
];

/** Why something did not work, short and in the language of the page. */
export function reason(error: string | null | undefined, fallback = '沒有成功'): string {
    let text = error?.trim() ?? '';
    try {
        const answer: unknown = JSON.parse(text);
        if (answer !== null && typeof answer === 'object') {
            const { message, error: inner, embeds } = answer as { message?: unknown; error?: unknown; embeds?: unknown };
            // Discord names the broken embed fields instead of sending a message.
            if (typeof message === 'string') text = message;
            else if (typeof inner === 'string') text = inner;
            else if (embeds) text = '嵌入訊息的內容不合 Discord 的規則';
        }
    } catch {
        // Plain text already.
    }
    const known = KNOWN.find(([pattern]) => pattern.test(text));
    if (known) return known[1];
    if (!text || text.startsWith('<')) return fallback;
    return text.length > 160 ? `${text.slice(0, 159)}…` : text;
}

const two = (value: number) => String(value).padStart(2, '0');

/** 剛剛, 5 分鐘前, 14:05, 昨天 14:05, 12/3 14:05, 2025/12/3 */
export function when(time: string | number | Date, now = new Date()): string {
    const at = new Date(time);
    if (Number.isNaN(at.getTime())) return '';
    const minutes = Math.floor((now.getTime() - at.getTime()) / 60_000);
    if (minutes < 1) return '剛剛';
    if (minutes < 60) return `${minutes} 分鐘前`;
    const clock = `${two(at.getHours())}:${two(at.getMinutes())}`;
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    if (at.getTime() >= midnight) return clock;
    if (at.getTime() >= midnight - 86_400_000) return `昨天 ${clock}`;
    const day = `${at.getMonth() + 1}/${at.getDate()}`;
    return at.getFullYear() === now.getFullYear() ? `${day} ${clock}` : `${at.getFullYear()}/${day}`;
}

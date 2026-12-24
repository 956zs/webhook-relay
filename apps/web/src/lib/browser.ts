/** The address a service sends its webhooks to. The page's own origin works behind any proxy or tunnel. */
export function hookUrl(slug: string): string {
    return `${window.location.origin}/hook/${slug}`;
}

/** Copy text. Without https the clipboard API is missing, so a hidden field is copied from instead. */
export async function copy(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        const field = document.createElement('textarea');
        field.value = text;
        (document.querySelector('dialog[open]') ?? document.body).append(field);
        field.select();
        const done = document.execCommand('copy');
        field.remove();
        return done;
    }
}

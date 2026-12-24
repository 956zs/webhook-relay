/** What Discord-blue stands in for when an embed has no colour of its own. */
export const DEFAULT_COLOR = 0x58b9ff;

const READABLE = 4.5;

const channels = (color: number) => [(color >> 16) & 255, (color >> 8) & 255, color & 255];

/** Contrast of a colour against black, from 1 to 21. */
export function contrastOnBlack(color: number): number {
    const [r, g, b] = channels(color).map((value) => {
        const share = value / 255;
        return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
    });
    return (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) / 0.05;
}

export function hex(color: number): string {
    return `#${(color & 0xffffff).toString(16).padStart(6, '0')}`;
}

/** An embed's colour as text on black: too dark ones are mixed with white until they can be read. */
export function onBlack(color: number | undefined): string {
    const own = color && Number.isInteger(color) && color > 0 && color <= 0xffffff ? color : DEFAULT_COLOR;
    for (let white = 0; white < 1; white += 0.04) {
        const mixed = channels(own).reduce((sum, value) => sum * 256 + Math.round(value + (255 - value) * white), 0);
        if (contrastOnBlack(mixed) >= READABLE) return hex(mixed);
    }
    return '#ffffff';
}

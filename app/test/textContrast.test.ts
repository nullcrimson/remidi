import { describe, expect, it } from 'vitest';

const css = Object.values(import.meta.glob<string>('../src/index.css', { query: '?raw', import: 'default', eager: true }))[0] ?? '';

/** The relative luminance of a colour of the theme, as WCAG 2 defines it. */
function luminance(token: string): number {
  const hex = new RegExp(`--color-${token}: #([0-9a-f]{6});`).exec(css)?.[1];
  if (hex === undefined) throw new Error(`the theme has no plain colour ${token}`);
  const [r = 0, g = 0, b = 0] = [0, 2, 4].map((at) => {
    const part = parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const contrast = (text: string, behind: string) => (luminance(text) + 0.05) / (luminance(behind) + 0.05);

describe('the colours of text', () => {
  it.each(['t1', 't2', 't3', 't4', 't5', 'accent', 'danger'])('%s is readable on the page and on a card', (text) => {
    expect(Math.min(contrast(text, 'page'), contrast(text, 'card'))).toBeGreaterThanOrEqual(4.5);
  });
});

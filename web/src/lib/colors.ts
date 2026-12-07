// Colour helpers: team colours must stay readable on both themes, and teammates share one colour,
// so charts tell them apart with dash style + marker, never colour alone (accessibility).

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const toHex = (r: number, g: number, b: number): string =>
  '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

function luminance([r, g, b]: [number, number, number]): number {
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrast(a: string, b: string): number {
  const la = luminance(hexToRgb(a));
  const lb = luminance(hexToRgb(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Nudge a colour towards white or black until it reaches `min` contrast against `bg`. */
export function ensureContrast(color: string, bg: string, min = 3): string {
  let [r, g, b] = hexToRgb(color);
  const towardWhite = luminance(hexToRgb(bg)) < 0.4;
  for (let i = 0; i < 30 && contrast(toHex(r, g, b), bg) < min; i++) {
    const t = towardWhite ? 255 : 0;
    r += (t - r) * 0.12;
    g += (t - g) * 0.12;
    b += (t - b) * 0.12;
  }
  return toHex(r, g, b);
}

/** Readable text colour (black or white) on top of a coloured badge. */
export const textOn = (bg: string): string => (luminance(hexToRgb(bg)) > 0.42 ? '#111' : '#fff');

export const COMPOUND_COLORS: Record<string, string> = {
  SOFT: '#ff3b3b', MEDIUM: '#ffd33d', HARD: '#f2f2f2', INTERMEDIATE: '#3ddc84', WET: '#3d8bff',
};
export const COMPOUND_LETTER: Record<string, string> = { SOFT: 'S', MEDIUM: 'M', HARD: 'H', INTERMEDIATE: 'I', WET: 'W' };

/** Line styles that distinguish teammates who share a colour. */
export const TEAMMATE_STYLES: { type: 'solid' | 'dashed' | 'dotted'; symbol: string }[] = [
  { type: 'solid', symbol: 'circle' },
  { type: 'dashed', symbol: 'diamond' },
  { type: 'dotted', symbol: 'triangle' },
  { type: 'solid', symbol: 'rect' },
];

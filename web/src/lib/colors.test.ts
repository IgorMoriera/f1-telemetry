import { describe, expect, it } from 'vitest';
import { COMPOUND_COLORS, COMPOUND_LETTER, TEAMMATE_STYLES, contrast, ensureContrast, textOn } from './colors';

describe('colour helpers', () => {
  it('computes the WCAG contrast ratio', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#777777')).toBeCloseTo(1, 5);
  });

  it('lifts a dark team colour on a dark background to a readable level, and leaves good colours alone', () => {
    const bg = '#0d1017';
    const fixed = ensureContrast('#1b2a49', bg); // navy on near-black: unreadable
    expect(contrast(fixed, bg)).toBeGreaterThanOrEqual(3);
    expect(ensureContrast('#ff8000', bg)).toBe('#ff8000');
  });

  it('darkens a pale colour on a light background', () => {
    const fixed = ensureContrast('#f5f5a0', '#ffffff');
    expect(contrast(fixed, '#ffffff')).toBeGreaterThanOrEqual(3);
  });

  it('picks black or white text for a badge', () => {
    expect(textOn('#ffd33d')).toBe('#111');
    expect(textOn('#1b2a49')).toBe('#fff');
  });

  it('has a colour and a letter for every compound, and enough teammate styles', () => {
    for (const c of ['SOFT', 'MEDIUM', 'HARD', 'INTERMEDIATE', 'WET']) {
      expect(COMPOUND_COLORS[c]).toMatch(/^#[0-9a-f]{6}$/i);
      expect(COMPOUND_LETTER[c]).toHaveLength(1);
    }
    expect(new Set(TEAMMATE_STYLES.map((s) => `${s.type}/${s.symbol}`)).size).toBe(TEAMMATE_STYLES.length);
    expect(TEAMMATE_STYLES.length).toBeGreaterThanOrEqual(2);
  });
});

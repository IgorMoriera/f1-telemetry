import { describe, expect, it } from 'vitest';
import { box, histogram, normalCurve, normalPdf, quantile, shape, summary } from './distributions';

describe('quantile and box', () => {
  it('interpolates between neighbours', () => {
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(quantile([1, 2, 3, 4, 5], 0.25)).toBe(2);
    expect(quantile([], 0.5)).toBeNaN();
  });

  it('puts far values outside the whiskers', () => {
    const b = box([10, 11, 12, 13, 14, 40])!;
    expect(b.median).toBe(12.5);
    expect(b.hi).toBe(14);
    expect(b.outliers).toEqual([40]);
    expect(b.n).toBe(6);
  });

  it('ignores values that are not numbers and returns null for nothing', () => {
    expect(box([NaN, 3])!.n).toBe(1);
    expect(box([])).toBeNull();
  });
});

describe('summary and shape', () => {
  it('is symmetric for symmetric data', () => {
    const s = summary([1, 2, 3, 4, 5]);
    expect(s.mean).toBe(3);
    expect(s.median).toBe(3);
    expect(s.skew).toBeCloseTo(0, 6);
    expect(shape(s.skew)).toBe('bell');
  });

  it('notices a long tail', () => {
    expect(shape(summary([1, 1, 1, 1, 2, 2, 3, 12]).skew)).toBe('tail-high');
    expect(shape(summary([-12, -3, -2, -2, -1, -1, -1, -1]).skew)).toBe('tail-low');
  });
});

describe('histogram and normal curve', () => {
  it('counts every value, clamping those outside the range', () => {
    const bins = histogram([-5, 0.1, 0.4, 0.6, 9], 0, 1, 0.5);
    expect(bins.map((b) => b.count)).toEqual([3, 2]);
    expect(bins.reduce((s, b) => s + b.share, 0)).toBeCloseTo(1, 10);
  });

  it('peaks at the mean and covers about all of the data', () => {
    expect(normalPdf(0, 0, 1)).toBeCloseTo(0.3989, 4);
    const curve = normalCurve({ mean: 0, sd: 1 }, -4, 4, 0.5, 160);
    const peak = curve.reduce((a, b) => (b[1] > a[1] ? b : a));
    expect(peak[0]).toBeCloseTo(0, 6);
    // Sum of the shares of the 16 bins, sampled at each bin centre.
    const total = Array.from({ length: 16 }, (_, i) => normalPdf(-3.75 + i * 0.5, 0, 1) * 0.5).reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(1, 2);
  });
});

import { describe, expect, it } from 'vitest';
import { bytes, dateLong, delta, hms, lapTime, pts, secs } from './format';

describe('formatting helpers', () => {
  it('formats lap times', () => {
    expect(lapTime(87_335)).toBe('1:27.335');
    expect(lapTime(59_999)).toBe('59.999');
    expect(lapTime(60_005)).toBe('1:00.005');
    expect(lapTime(null)).toBe('–');
    expect(lapTime(Number.NaN)).toBe('–');
  });

  it('formats signed deltas with a real minus sign', () => {
    expect(delta(123)).toBe('+0.123');
    expect(delta(-45)).toBe('−0.045');
    expect(delta(0)).toBe('0.000');
    expect(delta(undefined)).toBe('–');
  });

  it('formats race durations', () => {
    expect(hms(5_256_635)).toBe('1:27:36.635');
    expect(hms(87_335)).toBe('1:27.335');
    expect(hms(null)).toBe('–');
  });

  it('formats seconds, points and sizes', () => {
    expect(secs(2412)).toBe('2.412');
    expect(secs(null)).toBe('–');
    expect(pts(25)).toBe('25');
    expect(pts(12.5)).toBe('12.5');
    expect(bytes(512)).toBe('512 B');
    expect(bytes(340_000)).toBe('340 KB');
    expect(bytes(1_200_000)).toBe('1.2 MB');
    expect(bytes(2_500_000_000)).toBe('2.50 GB');
  });

  it('formats dates in UTC', () => {
    expect(dateLong('2026-12-06T23:30:00Z')).toBe('6 Dec 2026');
  });
});

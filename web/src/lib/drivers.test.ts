import { describe, expect, it } from 'vitest';
import { driverIdByCode } from './drivers';

const dims = {
  drivers: {
    'david-hampshire': { n: 'David Hampshire', c: 'HAM', i: 'gb', num: null },
    'lewis-hamilton': { n: 'Lewis Hamilton', c: 'HAM', i: 'gb', num: 44, h: 'https://example.test/ham.png' },
    'sergio-perez': { n: 'Sergio Pérez', c: 'PER', i: 'mx', num: 11 },
  },
};

describe('driverIdByCode', () => {
  it('prefers the entry whose name matches when a code is shared', () => {
    expect(driverIdByCode(dims, 'HAM', 'Lewis Hamilton')).toBe('lewis-hamilton');
    expect(driverIdByCode(dims, 'HAM', 'David Hampshire')).toBe('david-hampshire');
  });

  it('ignores accents and case in the name', () => {
    expect(driverIdByCode(dims, 'PER', 'SERGIO PEREZ')).toBe('sergio-perez');
  });

  it('matches a name that only differs by a suffix such as Jr.', () => {
    const jr = {
      drivers: {
        'bob-said': { n: 'Bob Said', c: 'SAI', i: 'us', num: null, h: 'https://example.test/said.png' },
        'carlos-sainz-jr': { n: 'Carlos Sainz Jr.', c: 'SAI', i: 'es', num: 55 },
      },
    };
    expect(driverIdByCode(jr, 'SAI', 'Carlos Sainz')).toBe('carlos-sainz-jr');
  });

  it('prefers a driver with a portrait when no name is known', () => {
    expect(driverIdByCode(dims, 'HAM')).toBe('lewis-hamilton');
  });

  it('returns null for an unknown code', () => {
    expect(driverIdByCode(dims, 'ZZZ', 'Nobody')).toBeNull();
  });
});

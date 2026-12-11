import { describe, expect, it } from 'vitest';
import { driverIdByCode, officialPhoto } from './drivers';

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

const photo = (slug: string) => `https://media.example.test/content/dam/fom-website/drivers/${slug[0]}/${slug}/x.png.transform/1col/image.png`;

describe('officialPhoto', () => {
  it('keeps a portrait whose address names the same person', () => {
    expect(officialPhoto({ n: 'Max Verstappen', h: photo('MAXVER01_Max_Verstappen') })).not.toBeNull();
    expect(officialPhoto({ n: 'Nico Hülkenberg', h: photo('NICHUL01_Nico_Hulkenberg') })).not.toBeNull();
    // One name continues the other.
    expect(officialPhoto({ n: 'Carlos Sainz Jr.', h: photo('CARSAI01_Carlos_Sainz') })).not.toBeNull();
  });

  it('drops the portrait of a namesake who shares the three-letter code', () => {
    expect(officialPhoto({ n: 'Jos Verstappen', h: photo('MAXVER01_Max_Verstappen') })).toBeNull();
    expect(officialPhoto({ n: 'Michael Schumacher', h: photo('MICSCH02_Mick_Schumacher') })).toBeNull();
    expect(officialPhoto({ n: 'Gilles Villeneuve', h: photo('LANSTR01_Lance_Stroll') })).toBeNull();
  });

  it('has nothing for a missing address or the text "None"', () => {
    expect(officialPhoto({ n: 'Max Verstappen' })).toBeNull();
    expect(officialPhoto({ n: 'Max Verstappen', h: 'None' })).toBeNull();
    expect(officialPhoto(undefined)).toBeNull();
  });

  it('keeps an address that names nobody, since there is nothing to check it against', () => {
    expect(officialPhoto({ n: 'Lewis Hamilton', h: 'https://example.test/ham.png' })).toBe('https://example.test/ham.png');
  });
});

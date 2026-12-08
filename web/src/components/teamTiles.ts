// The tile behind each team's symbol: the colour of the team's own identity, so that no two logos sit on plain white.
// `ink` redraws artwork made for white paper so that it reads on that colour.
export interface Tile {
  bg: string;
  ink?: 'white' | 'black' | 'invert';
}

export const INK: Record<NonNullable<Tile['ink']>, string> = {
  white: 'brightness(0) invert(1)',
  black: 'brightness(0)',
  invert: 'invert(1)',
};

export const TILES: Record<string, Tile> = {
  'alfa-romeo': { bg: '#8c0f1f', ink: 'white' },
  alphatauri: { bg: '#12284a', ink: 'white' },
  alpine: { bg: '#0072ce', ink: 'white' },
  'aston-martin': { bg: '#00594f', ink: 'white' },
  audi: { bg: '#f0300a', ink: 'white' },
  cadillac: { bg: '#000000', ink: 'invert' },
  ferrari: { bg: '#d40000' },
  'force-india': { bg: '#14213d' },
  haas: { bg: '#101010' },
  'kick-sauber': { bg: '#52e252', ink: 'black' },
  mclaren: { bg: '#ff8000', ink: 'black' },
  mercedes: { bg: '#00857c', ink: 'white' },
  'racing-bulls': { bg: '#2b46c8', ink: 'white' },
  'racing-point': { bg: '#f596c8' },
  rb: { bg: '#2b46c8', ink: 'white' },
  'red-bull': { bg: '#001e3c' },
  renault: { bg: '#ffe000', ink: 'black' },
  sauber: { bg: '#d0180d' },
  'toro-rosso': { bg: '#102a6b', ink: 'white' },
  williams: { bg: '#0a50c8', ink: 'white' },
};

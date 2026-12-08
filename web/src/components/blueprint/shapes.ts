// Geometry of the generic car for each season, in millimetres.
// Follows the rules: wheelbase (from 2022), width, wheel and tyre sizes, the 2021 floor cut. The rest is illustrative.
import type { Season } from '../../content/car/specs';

export type Generation = 'bargeboard' | 'tunnel' | 'active';

export interface Dimensions {
  wheelbase: number;
  width: number;
  tyreFront: number;
  tyreRear: number;
  tyreDia: number;
  rimDia: number;
  frontOverhang: number;
  rearOverhang: number;
  floorHalf: number;
}

export interface Shape {
  dim: Dimensions;
  gen: Generation;
  floorCut: boolean;
}

const BARGEBOARD: Dimensions = { wheelbase: 3700, width: 2000, tyreFront: 378, tyreRear: 462, tyreDia: 670, rimDia: 358, frontOverhang: 1150, rearOverhang: 800, floorHalf: 800 };
const TUNNEL: Dimensions = { wheelbase: 3600, width: 2000, tyreFront: 360, tyreRear: 455, tyreDia: 720, rimDia: 491, frontOverhang: 1150, rearOverhang: 800, floorHalf: 790 };
const ACTIVE: Dimensions = { wheelbase: 3400, width: 1900, tyreFront: 335, tyreRear: 425, tyreDia: 710, rimDia: 496, frontOverhang: 1100, rearOverhang: 720, floorHalf: 715 };

const bargeboard2020: Shape = { dim: BARGEBOARD, gen: 'bargeboard', floorCut: false };
const bargeboard2021: Shape = { dim: BARGEBOARD, gen: 'bargeboard', floorCut: true };
const tunnel: Shape = { dim: TUNNEL, gen: 'tunnel', floorCut: false };
const active: Shape = { dim: ACTIVE, gen: 'active', floorCut: false };

export const SHAPES: Record<Season, Shape> = {
  2020: bargeboard2020,
  2021: bargeboard2021,
  2022: tunnel,
  2023: tunnel,
  2024: tunnel,
  2025: tunnel,
  2026: active,
  2027: active,
  2028: active,
};

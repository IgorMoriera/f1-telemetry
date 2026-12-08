// A generic single-seater as a technical drawing: side elevation above, plan view below.
// Black sheet, white lines; the parts that changed take the colour of their category.
import type { ReactNode } from 'react';
import type { Part } from '../../content/car/specs';
import type { Shape } from './shapes';

export interface Marker { id: string; n: number; part: Part; color: string; label: string }

interface Props {
  shape: Shape;
  /** The season compared against, drawn dashed behind the car. */
  ghost?: Shape;
  /** Colour per changed part. */
  tint: Partial<Record<Part, string>>;
  selected: Part | null;
  /** 0 = wings set for corners, 1 = open for the straight. */
  straight: number;
  markers: Marker[];
  selectedMarker: string | null;
  onSelect: (id: string) => void;
}

const S = 0.145;
const OX = 207;
const GY = 272;
const CY = 570;
const LINE = '#e9edf2';
const FAINT = '#59616d';
const GHOST = '#6b7482';

const X = (x: number) => +(OX + x * S).toFixed(1);
const Z = (z: number) => +(GY - z * S).toFixed(1);
const Y = (y: number) => +(CY + y * S).toFixed(1);

type Cmd = ['M' | 'L', number, number] | ['Q', number, number, number, number] | ['Z'];

function d(cmds: Cmd[], fy: (v: number) => number): string {
  return cmds
    .map((c) => {
      if (c[0] === 'Z') return 'Z';
      const points: string[] = [];
      for (let i = 1; i < c.length; i += 2) points.push(`${X(c[i] as number)} ${fy(c[i + 1] as number)}`);
      return c[0] + points.join(' ');
    })
    .join('');
}

interface BodyProps { shape: Shape; ghost?: boolean; tint: Props['tint']; selected: Part | null; straight: number }

function Car({ shape, ghost = false, tint, selected, straight }: BodyProps) {
  const { dim: p, gen, floorCut } = shape;
  const wb = p.wheelbase;
  const half = p.width / 2;
  const fo = p.frontOverhang;
  const re = wb + p.rearOverhang;
  const nose = -(fo - 150);
  const radius = p.tyreDia / 2;
  const axleZ = radius;

  const ghostStyle = { stroke: GHOST, strokeWidth: 1, strokeDasharray: '4 4', fill: 'none' } as const;
  /** Plain bodywork; takes the colour of the part if that part changed. */
  const line = (part?: Part) => {
    if (ghost) return ghostStyle;
    // Mass has no shape of its own: the outline only lights up while that item is selected.
    const color = part && (part !== 'body' || selected === 'body') ? tint[part] : undefined;
    if (!color) return { stroke: LINE, strokeWidth: 1.35, fill: 'none', strokeLinejoin: 'round' as const };
    const on = selected === part;
    // The body lines are open strokes: filling them would paint over the rest of the drawing.
    return { stroke: color, strokeWidth: on ? 2.6 : 1.5, fill: part === 'body' ? 'none' : color, fillOpacity: on ? 0.28 : 0.08, strokeLinejoin: 'round' as const };
  };
  /** Hidden internals: dashed. */
  const inner = (part: Part) => {
    if (ghost) return ghostStyle;
    const color = tint[part];
    const on = selected === part;
    return {
      stroke: color ?? FAINT, strokeWidth: on ? 2.2 : 1, strokeDasharray: '5 4',
      fill: color ?? 'none', fillOpacity: on ? 0.25 : 0.05,
    };
  };

  const out: ReactNode[] = [];
  let k = 0;
  const path = (cmds: Cmd[], style: object, fy = Z) => out.push(<path key={k++} d={d(cmds, fy)} {...style} />);

  // ---- side elevation ----
  path([['M', nose, 290], ['Q', -480, 430, -150, 520], ['Q', 250, 650, 950, 670], ['L', 1050, 610], ['L', 1760, 610], ['L', 1830, 950],
    ['L', 2080, 965], ['Q', 2650, 850, wb - 420, 560], ['L', wb + 160, 430], ['L', wb + 560, 390], ['L', wb + 560, 300], ['L', wb + 120, 275]], line('body'));
  path([['M', nose, 290], ['L', nose, 225], ['Q', -420, 300, -80, 350], ['L', 420, 240], ['L', 560, 125]], line('body'));
  path([['M', 1180, 260], ['L', 1200, 580], ['Q', 1750, 640, 2250, 540], ['Q', 2850, 330, wb - 520, 215], ['L', wb - 640, 105]], line('body'));
  // halo and helmet
  path([['M', 880, 670], ['Q', 1010, 880, 1260, 885], ['Q', 1650, 875, 1900, 790]], line());
  path([['M', 930, 672], ['Q', 1045, 845, 1260, 860], ['Q', 1620, 850, 1840, 775]], line());
  out.push(<circle key={k++} cx={X(1560)} cy={Z(720)} r={135 * S} {...line()} />);
  // floor: flat with a small diffuser, tunnels with a tall one, or the flatter 2026 floor
  if (gen === 'bargeboard') {
    path([['M', 480, 105], ['L', 540, 62], ['L', wb - 380, 62], ['L', wb + 330, 240], ['L', wb + 290, 250], ['L', wb - 390, 100], ['L', 560, 100], ['Z']], line('floor'));
  } else if (gen === 'tunnel') {
    path([['M', 480, 150], ['Q', 800, 40, 1400, 62], ['L', wb - 900, 62], ['Q', wb - 100, 70, wb + 400, 360], ['L', wb + 310, 365], ['Q', wb - 150, 130, wb - 900, 110], ['L', 1400, 110], ['Q', 900, 120, 600, 220], ['Z']], line('floor'));
  } else {
    path([['M', 480, 110], ['L', 560, 62], ['L', wb - 380, 62], ['Q', wb + 60, 90, wb + 380, 300], ['L', wb + 300, 305], ['Q', wb - 20, 125, wb - 380, 100], ['L', 620, 100], ['Z']], line('floor'));
  }
  // power unit, seen through the bodywork
  path([['M', 1900, 320], ['L', 1900, 640], ['L', 2330, 640], ['L', 2330, 320], ['Z']], inner('fuelTank'));
  path([['M', 1900, 150], ['L', 1900, 300], ['L', 2330, 300], ['L', 2330, 150], ['Z']], inner('battery'));
  path([['M', 2350, 470], ['L', 2390, 470]], inner('fuelFlow'));
  path([['M', 2390, 330], ['L', 2390, 580], ['L', 2900, 510], ['L', 2900, 170], ['L', 2620, 170], ['L', 2620, 330], ['Z']], inner('engine'));
  path([['M', 2390, 170], ['L', 2390, 310], ['L', 2600, 310], ['L', 2600, 170], ['Z']], inner('motor'));
  path([['M', 2930, 330], ['L', 2930, 520], ['L', wb - 430, 470], ['L', wb - 430, 330], ['Z']], inner('turbo'));
  // wake control: bargeboards, arches over the front wheels, or boards ahead of the sidepods
  if (gen === 'bargeboard') {
    for (const [x, h] of [[470, 430], [640, 470], [810, 520]] as const) path([['M', x, 120], ['Q', x + 20, h - 60, x + 190, h], ['L', x + 200, 120]], line('wake'));
  } else if (gen === 'active') {
    path([['M', 900, 130], ['L', 960, 470], ['Q', 1040, 520, 1130, 480], ['L', 1090, 130], ['Z']], line('wake'));
  }
  // front wing
  const frontFlat = gen === 'active' ? straight : 0;
  path([['M', -fo, 70], ['L', -fo + 70, 300], ['Q', -fo + 260, 320, -fo + 470, 300], ['L', -fo + 520, 70], ['Z']], line());
  path([['M', -fo + 10, 95], ['Q', -fo + 220, 90, -fo + 430, 150], ['L', -fo + 420, 172], ['Q', -fo + 220, 125, -fo + 20, 118], ['Z']], line('frontWing'));
  if (gen === 'bargeboard') {
    path([['M', -fo + 140, 135], ['Q', -fo + 300, 140, -fo + 450, 215]], line('frontWing'));
    path([['M', -fo + 260, 215], ['Q', -fo + 380, 230, -fo + 475, 300]], line('frontWing'));
  }
  out.push(
    <g key={k++} transform={`rotate(${(19 * frontFlat).toFixed(1)} ${X(-fo + 232)} ${Z(176)})`}>
      <path d={d([['M', -fo + 230, 165], ['Q', -fo + 360, 185, -fo + 480, 285], ['L', -fo + 455, 295], ['Q', -fo + 340, 215, -fo + 225, 188], ['Z']], Z)} {...line('frontWing')} />
    </g>,
  );
  // rear wing
  path([['M', wb + 240, 380], ['L', wb + 400, 820]], line());
  path([['M', wb + 250, 540], ['L', wb + 300, 960], ['L', re, 960], ['L', re - 20, 700], ['L', wb + 520, 540], ['Z']], line());
  path([['M', wb + 330, 800], ['Q', wb + 480, 780, re - 190, 860], ['L', re - 200, 890], ['Q', wb + 480, 830, wb + 340, 840], ['Z']], line('rearWing'));
  out.push(
    <g key={k++} transform={`rotate(${(20 * straight).toFixed(1)} ${X(re - 35)} ${Z(962)})`}>
      <path d={d([['M', re - 215, 885], ['Q', re - 110, 900, re - 25, 955], ['L', re - 45, 968], ['Q', re - 125, 930, re - 225, 912], ['Z']], Z)} {...line('rearWing')} />
    </g>,
  );
  if (gen === 'tunnel') path([['M', wb + 400, 470], ['Q', wb + 520, 460, wb + 660, 530], ['L', wb + 640, 550], ['Q', wb + 520, 500, wb + 405, 500], ['Z']], line('rearWing'));
  // wheels are drawn last: they hide what is behind them
  for (const ax of [0, wb]) {
    const cx = X(ax);
    const cy = Z(axleZ);
    if (!ghost) out.push(<circle key={k++} cx={cx} cy={cy} r={radius * S} fill="#000" />);
    out.push(<circle key={k++} cx={cx} cy={cy} r={radius * S} {...line('tyreDia')} />);
    out.push(<circle key={k++} cx={cx} cy={cy} r={(p.rimDia / 2) * S} {...(ghost ? ghostStyle : line('rim'))} />);
    out.push(<circle key={k++} cx={cx} cy={cy} r={60 * S} {...line()} />);
    if (!ghost) {
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        const r1 = 60 * S;
        const r2 = (p.rimDia / 2 - 12) * S;
        out.push(<line key={k++} x1={cx + Math.cos(a) * r1} y1={cy + Math.sin(a) * r1} x2={cx + Math.cos(a) * r2} y2={cy + Math.sin(a) * r2} stroke={FAINT} />);
      }
    }
  }
  if (gen === 'tunnel') {
    const top = p.tyreDia + 40;
    path([['M', -300, top - 60], ['Q', -40, top + 70, 270, top - 20], ['L', 250, top - 55], ['Q', -40, top + 25, -290, top - 95], ['Z']], line('wake'));
  }

  // ---- plan view, one side at a time ----
  for (const s of [1, -1]) {
    const V = (v: number) => Y(s * v);
    const fl = p.floorHalf;
    const floorEdge: Cmd[] = floorCut
      ? [['L', wb - 900, fl], ['L', wb, 640], ['L', wb + 340, 480]]
      : [['L', wb - 470, fl - 20], ['L', wb - 430, 500], ['L', wb + 340, 480]];
    path([['M', 520, 0], ['L', 560, 330], ['Q', 800, fl, 1200, fl], ...floorEdge, ['L', wb + 360, 0]], line('floor'), V);
    const frontIn = half - p.tyreFront;
    const rearIn = half - p.tyreRear;
    path([['M', -120, 170], ['L', 0, frontIn], ['L', 430, 285]], line(), V);
    path([['M', wb - 470, 190], ['L', wb, rearIn], ['L', wb + 90, 140]], line(), V);
    // front wing
    path([['M', -fo, 0], ['Q', -fo + 40, half * 0.55, -fo + 170, half - 40], ['L', -fo + 520, half - 40], ['Q', -fo + 380, half * 0.5, -fo + 330, 0]], line('frontWing'), V);
    path([['M', -fo + 150, 60], ['Q', -fo + 200, half * 0.55, -fo + 330, half - 60]], line('frontWing'), V);
    if (gen === 'bargeboard') path([['M', -fo + 240, 90], ['Q', -fo + 290, half * 0.55, -fo + 430, half - 60]], line('frontWing'), V);
    // body
    path([['M', nose - 60, 0], ['Q', nose - 40, 75, nose + 90, 90], ['L', 250, 215], ['L', 950, 320], ['L', 1750, 330], ['L', 1900, 230]], line('body'), V);
    path([['M', 1190, 340], ['L', 1160, 640], ['Q', 1500, 730, 2000, 700], ['Q', 2600, 620, 2950, 420], ['L', wb - 380, 200], ['L', wb + 120, 130], ['L', wb + 520, 70], ['L', wb + 520, 0]], line('body'), V);
    path([['M', 930, 0], ['Q', 960, 200, 1250, 240], ['L', 1800, 215], ['Q', 1870, 160, 1870, 0]], line(), V);
    path([['M', 900, 22], ['L', 1240, 30], ['Q', 1330, 290, 1850, 255]], line(), V);
    // power unit
    path([['M', 1900, 0], ['L', 1900, 215], ['L', 2330, 225], ['L', 2330, 0]], inner('fuelTank'), V);
    path([['M', 2390, 0], ['L', 2390, 200], ['L', 2900, 170], ['L', 2900, 0]], inner('engine'), V);
    path([['M', 2930, 0], ['L', 2930, 120], ['L', wb - 430, 110], ['L', wb - 430, 0]], inner('turbo'), V);
    // wake control
    if (gen === 'bargeboard') {
      for (const [x, y] of [[420, 330], [560, 450], [700, 560]] as const) path([['M', x, y - 90], ['Q', x + 200, y, x + 420, y + 20]], line('wake'), V);
    } else if (gen === 'active') {
      path([['M', 850, 640], ['Q', 1020, 640, 1150, 560]], line('wake'), V);
      path([['M', 880, 600], ['Q', 1020, 600, 1140, 520]], line('wake'), V);
    }
    // rear wing
    path([['M', wb + 260, 0], ['L', wb + 260, 520], ['L', re, 520], ['L', re, 0]], line('rearWing'), V);
    path([['M', re - 210, 0], ['L', re - 210, 520]], line('rearWing'), V);
    // wheels
    for (const [ax, tw] of [[0, p.tyreFront], [wb, p.tyreRear]] as const) {
      const y = Math.min(CY + s * (half - tw) * S, CY + s * half * S);
      out.push(<rect key={k++} x={X(ax - radius)} y={y} width={p.tyreDia * S} height={tw * S} rx={85 * S} {...line('tyreWidth')} />);
      for (const f of [0.33, 0.66]) {
        out.push(<line key={k++} x1={X(ax - radius + 30)} x2={X(ax + radius - 30)} y1={y + tw * S * f} y2={y + tw * S * f} stroke={ghost ? '#4b5462' : FAINT} />);
      }
    }
    if (gen === 'tunnel') path([['M', -250, half - p.tyreFront - 20], ['Q', 0, half - p.tyreFront - 90, 250, half - p.tyreFront - 20]], line('wake'), V);
  }
  out.push(<circle key={k++} cx={X(1560)} cy={CY} r={135 * S} {...line()} />);
  return <g>{out}</g>;
}

/** Where each marker sits, and the point of the car it ties to. */
function anchor(part: Part, shape: Shape): { at: [number, number]; to?: [number, number] } {
  const { wheelbase: wb, frontOverhang: fo, rearOverhang: ro, width, tyreDia } = shape.dim;
  switch (part) {
    case 'wheelbase': return { at: [X(wb * 0.2), GY + 40] };
    case 'body': return { at: [X(620), Z(940)], to: [X(850), Z(665)] };
    case 'width': return { at: [X(wb + ro) + 42, CY - 90] };
    case 'floor': return { at: [X(1250), Z(-70)], to: [X(1250), Z(62)] };
    case 'frontWing': return { at: [X(-fo + 150), Z(500)], to: [X(-fo + 280), Z(300)] };
    case 'rearWing': return { at: [X(wb + ro - 100), Z(1230)], to: [X(wb + ro - 100), Z(965)] };
    case 'wake': return { at: [X(780), Z(1220)], to: [X(shape.gen === 'tunnel' ? 120 : 900), Z(shape.gen === 'tunnel' ? tyreDia + 60 : 460)] };
    case 'rim': return { at: [X(-80), Z(1050)], to: [X(0), Z(tyreDia / 2 + shape.dim.rimDia / 2)] };
    case 'tyreDia': return { at: [X(wb + 140), Z(1000)], to: [X(wb + 60), Z(tyreDia)] };
    case 'tyreWidth': return { at: [X(wb + 150), Y(-width / 2 - 170)] };
    case 'fuelTank': return { at: [X(1750), Z(1260)], to: [X(2050), Z(560)] };
    case 'fuelFlow': return { at: [X(2180), Z(1300)], to: [X(2370), Z(470)] };
    case 'engine': return { at: [X(2620), Z(1210)], to: [X(2700), Z(450)] };
    case 'turbo': return { at: [X(3060), Z(1120)], to: [X(3000), Z(430)] };
    case 'battery': return { at: [X(1900), Z(-80)], to: [X(2100), Z(220)] };
    case 'motor': return { at: [X(2560), Z(-80)], to: [X(2500), Z(220)] };
  }
}

export function CarDrawing({ shape, ghost, tint, selected, straight, markers, selectedMarker, onSelect }: Props) {
  const { wheelbase: wb, width, rearOverhang, tyreDia } = shape.dim;
  const dimY = GY + 40;
  const widthX = X(wb + rearOverhang) + 42;
  const wbColor = tint.wheelbase ?? '#8a94a3';
  const wColor = tint.width ?? '#8a94a3';
  const grid: ReactNode[] = [];
  for (let x = 0; x <= 960; x += 40) grid.push(<line key={`v${x}`} x1={x} y1={0} x2={x} y2={740} stroke="#10141b" />);
  for (let y = 0; y <= 740; y += 40) grid.push(<line key={`h${y}`} x1={0} y1={y} x2={960} y2={y} stroke="#10141b" />);

  // Two topics can point at the same part (the battery has two): step the second one aside.
  const used = new Map<Part, number>();

  return (
    <svg viewBox="0 0 960 740" className="block h-auto w-full min-w-[680px] rounded-lg" role="img"
      aria-label="Side and plan view of a generic Formula 1 car, with the changed parts in colour" style={{ background: '#000' }}>
      <defs>
        {[['arrow-wb', wbColor], ['arrow-w', wColor]].map(([id, color]) => (
          <marker key={id} id={id} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1L10 5L0 9z" fill={color} />
          </marker>
        ))}
      </defs>
      {grid}
      <line x1={20} y1={GY} x2={940} y2={GY} stroke={FAINT} />
      <line x1={20} y1={CY} x2={940} y2={CY} stroke={FAINT} strokeDasharray="14 4 2 4" />
      <text x={20} y={30} fill="#8a94a3" fontSize={12} letterSpacing={2}>SIDE ELEVATION</text>
      <text x={20} y={400} fill="#8a94a3" fontSize={12} letterSpacing={2}>PLAN VIEW</text>

      {ghost && <Car shape={ghost} ghost tint={{}} selected={null} straight={0} />}
      <Car shape={shape} tint={tint} selected={selected} straight={straight} />

      {[0, wb].map((x) => <line key={x} x1={X(x)} x2={X(x)} y1={Z(tyreDia / 2)} y2={dimY + 8} stroke={wbColor} strokeDasharray="3 4" />)}
      <line x1={X(0)} x2={X(wb)} y1={dimY} y2={dimY} stroke={wbColor} strokeWidth={selected === 'wheelbase' ? 2.4 : 1.2} markerStart="url(#arrow-wb)" markerEnd="url(#arrow-wb)" />
      <text x={X(wb / 2)} y={dimY + 24} fill={wbColor} fontSize={15} textAnchor="middle">
        {shape.gen === 'bargeboard' ? 'WHEELBASE: NO LIMIT (drawn at 3700 mm)' : `WHEELBASE ≤ ${Math.round(wb)} mm`}
      </text>
      <line x1={widthX} x2={widthX} y1={Y(-width / 2)} y2={Y(width / 2)} stroke={wColor} strokeWidth={selected === 'width' ? 2.4 : 1.2} markerStart="url(#arrow-w)" markerEnd="url(#arrow-w)" />
      <text transform={`translate(${widthX + 20} ${CY}) rotate(-90)`} fill={wColor} fontSize={15} textAnchor="middle">WIDTH {Math.round(width)} mm</text>

      {markers.map((m) => {
        const { at, to } = anchor(m.part, shape);
        const step = used.get(m.part) ?? 0;
        used.set(m.part, step + 1);
        const x = at[0] + step * 28;
        const y = at[1];
        const on = selectedMarker === m.id;
        return (
          <g key={m.id} onClick={() => onSelect(m.id)} style={{ cursor: 'pointer' }}>
            <title>{m.label}</title>
            {to && <line x1={x} y1={y} x2={to[0]} y2={to[1]} stroke={m.color} />}
            <circle cx={x} cy={y} r={on ? 14 : 11.5} fill={on ? m.color : '#000'} stroke={m.color} strokeWidth={1.6} />
            <text x={x} y={y + 4} textAnchor="middle" fontSize={12} fontWeight={600} fill={on ? '#000' : m.color}>{m.n}</text>
          </g>
        );
      })}
    </svg>
  );
}

import * as THREE from 'three';
import type {
  AlbumCover,
  CameraPose,
  CasePose,
  MotionKind,
  TransitionConfig,
} from '../types/showcase';
import { OPEN, PI, R, bo, cl, makePose, out3, seg, wv } from './math';

export const SCENE_DURATION = 6.5;
export const TRANSITION_DURATION = 1.9;
export const INDIVIDUAL_DURATION = 8;
export const SPOTLIGHT_INDEX = 6;

export const PODIUM_RANK = [SPOTLIGHT_INDEX, 0, 1] as const;
export const PODIUM_X = [0, -3.4, 3.4] as const;
export const PODIUM_H = [2.0, 1.4, 0.9] as const;
export const PODIUM_Y = -3.2;

export type LayoutFn = (i: number, t: number, prev: CasePose) => CasePose;
export type CameraFn = (t: number) => CameraPose;
export type DelayFn = (i: number) => number;

const deg = THREE.MathUtils.degToRad;
const tunnelZ = (t: number): number => 8 - 62 * seg(t, 0.3, 5.9);

interface OffsetSpec {
  x?: number;
  y?: number;
  z?: number;
  rx?: number;
  ry?: number;
  s?: number;
  b?: number;
}

const ENTER_OFFSETS: OffsetSpec[] = [
  { y: -8 },
  { x: -12, ry: -1.5 },
  { x: 12 },
  { y: 9, b: 1 },
  { z: -18, s: 0.3 },
  { y: -8, rx: 0.6 },
  { z: -18, s: 0.3 },
  { x: -12 },
  { y: 8 },
  { z: -18, s: 0.3 },
];

const EXIT_OFFSETS: OffsetSpec[] = [
  { y: 8 },
  { x: 12, ry: 1.5 },
  { x: -12 },
  { y: -9 },
  { z: -18, s: 0.3 },
  { y: 8 },
  { x: 12 },
  { x: 12 },
  { y: -8 },
  { y: 9 },
];

const INDIVIDUAL_STYLES: Array<(t: number, p: CasePose) => void> = [
  // lift-off reveal
  (t, p) => {
    p.ry = -0.9 + 1.2 * seg(t, 0.3, 6.5);
    p.lid = OPEN * seg(t, 1.8, 3.6) * (1 - seg(t, 6.3, 7));
  },
  // turntable, low angle
  (t, p) => {
    p.ry = t * 0.75;
    p.rz = 0.05 * Math.sin(t);
    p.lid = OPEN * 0.5 * seg(t, 1.5, 3);
  },
  // disc out
  (t, p) => {
    p.ry = -0.35;
    p.lid = OPEN * seg(t, 1, 2) * (1 - seg(t, 6.8, 7.5));
    const o = seg(t, 2.2, 3.6) * (1 - seg(t, 5.2, 6.5));
    p.dx = 1.9 * o;
    p.dz = 1.5 * o;
    p.dsp = -8 * o;
  },
  // drop and bounce
  (t, p) => {
    p.ry = 0.4 * Math.sin(t * 0.9);
    p.rz = 0.05 * Math.sin(t * 1.7);
    p.lid = OPEN * seg(t, 3, 4.4) * (1 - seg(t, 6.5, 7.3));
  },
  // tumble
  (t, p) => {
    const f = seg(t, 1.2, 4.2);
    p.rx = 2 * PI * f;
    p.y = 0.9 * Math.sin(PI * f);
    p.ry = 0.25;
    p.lid = OPEN * seg(t, 4.6, 5.8) * (1 - seg(t, 6.8, 7.5));
  },
  // exploded layers
  (t, p) => {
    const e = seg(t, 1, 3) * (1 - seg(t, 5.2, 7));
    p.ex = e;
    p.ry = -0.7 * e + 0.15 * Math.sin(t * 0.5);
    p.rx = 0.18 * e;
    p.s = 1.3 - 0.15 * e;
  },
  // macro push-in (camera does the work)
  (t, p) => {
    p.ry = 0.12 * Math.sin(t * 0.5);
  },
  // laid flat
  (t, p) => {
    const o = seg(t, 1, 3) * (1 - seg(t, 6, 7.2));
    p.lid = -PI * 0.97 * o;
    p.x = 1.75 * o;
    p.ry = -0.2 * o;
  },
  // 360 camera orbit
  (t, p) => {
    p.lid = OPEN * 0.6 * seg(t, 1, 2.5) * (1 - seg(t, 6.8, 7.4));
  },
  // dolly-zoom hero
  (t, p) => {
    p.rz = 0.18 * Math.sin(t * 0.6);
    p.ry = -0.5 + 0.7 * seg(t, 0.5, 7);
    p.lid = OPEN * seg(t, 3, 4.5) * (1 - seg(t, 6.8, 7.5));
  },
];

const INDIVIDUAL_CAMS: CameraFn[] = [
  (t) => [0, 0.2, 9.5 - 1.8 * seg(t, 0, INDIVIDUAL_DURATION), 0, 0, 0, 40],
  (t) => [1.5 * Math.sin(t * 0.5), -2.2, 8.5, 0, 0.2, 0, 42],
  (t) => {
    const x = -2 + 5 * seg(t, 0.5, 7.5);
    return [x, 0.3, 9.5, x * 0.3, 0, 0, 40];
  },
  () => [0, 0.4, 10, 0, 0, 0, 40],
  () => [0, 0.4, 12, 0, 0, 0, 40],
  (t) => [4 * Math.sin(t * 0.35), 1.2, 10.5, 0, 0, 0, 40],
  (t) => {
    const b = seg(t, 0.6, 2.6) * (1 - seg(t, 5.8, 7.4));
    const p = seg(t, 2.6, 5.8) * 2 * PI;
    return [
      1.4 * Math.sin(p) * b,
      0.6 * Math.sin(p * 2) * b,
      10 - 6.4 * b,
      0.5 * Math.sin(p) * b,
      0.25 * Math.sin(p * 2) * b,
      0,
      40,
    ];
  },
  () => [0, 2.8, 9.5, 0.9, 0, 0, 40],
  (t) => {
    const a = 2 * PI * seg(t, 0.3, 7.7);
    return [10 * Math.sin(a), 1.2, 10 * Math.cos(a), 0, 0, 0, 40];
  },
  (t) => {
    const s = seg(t, 0.5, 7.2);
    const fov = 22 + 38 * s;
    const d = (12 * Math.tan(deg(11))) / Math.tan(deg(fov / 2));
    return [0.4, 0.3, d, 0, 0, 0, fov];
  },
];

export const SCENE_TRANSITIONS: TransitionConfig[] = (
  [
    {},
    { m: 'spiral', cam: 'punch' },
    { m: 'morph' },
    { m: 'spiral' },
    { m: 'flip' },
    { m: 'implode', cam: 'punch' },
    { fx: 'flash' },
    { m: 'burst' },
    { m: 'drop' },
    { m: 'implode', cam: 'whip' },
    { fx: 'iris' },
    { fx: 'dip' },
    { fx: 'wipe' },
    { m: 'spiral', cam: 'punch' },
    { fx: 'iris' },
    { m: 'drop', cam: 'whip' },
    { fx: 'wipe' },
    { fx: 'flash' },
    { m: 'implode', cam: 'punch' },
    { fx: 'dip' },
    { m: 'spiral', cam: 'whip' },
    { fx: 'wipe' },
    { fx: 'flash' },
    { m: 'burst', cam: 'punch' },
    { fx: 'dip' },
  ] as Array<Partial<TransitionConfig>>
).map((o) => ({ fx: null, m: 'morph', cam: 'smooth', ...o }));

export const BROWSE_TRANSITIONS: TransitionConfig[] = (
  [
    { m: 'spiral', cam: 'punch' },
    { m: 'flip' },
    { m: 'drop', cam: 'whip' },
    { m: 'burst', cam: 'punch' },
    { m: 'implode', cam: 'punch' },
    { fx: 'flash' },
    { fx: 'iris' },
    { fx: 'wipe' },
    { fx: 'dip' },
  ] as Array<Partial<TransitionConfig>>
).map((o) => ({ fx: null, m: 'morph', cam: 'smooth', ...o }));

export function applyTransitionPath(
  o: CasePose,
  a: CasePose,
  b: CasePose,
  k: number,
  flo: number,
  sg: number,
  i: number,
  m: MotionKind,
): void {
  if (m === 'implode') {
    const q = 1 - k;
    o.x = q * q * a.x + k * k * b.x;
    o.y = q * q * a.y + k * k * b.y;
    o.z = q * q * a.z + k * k * b.z - flo * 3;
    o.s *= 1 - 0.35 * flo;
    o.ry += flo * 3 * sg;
  } else if (m === 'spiral') {
    const th = flo * 2.4;
    const c = Math.cos(th);
    const s = Math.sin(th);
    const x = o.x;
    const z = o.z;
    o.x = x * c + z * s;
    o.z = -x * s + z * c;
    o.ry += th;
  } else if (m === 'burst') {
    const d = [R(i, 11) - 0.5, R(i, 12) - 0.5, R(i, 13) - 0.5];
    const n = Math.hypot(...d) || 1;
    o.x += (d[0] / n) * 14 * flo;
    o.y += (d[1] / n) * 9 * flo;
    o.z += (d[2] / n) * 10 * flo;
    o.rx += flo * 3 * (R(i, 14) - 0.5);
    o.ry += flo * 4 * (R(i, 15) - 0.5);
  } else if (m === 'drop') {
    o.y -= flo * 11;
    o.rz += flo * 0.8 * sg;
  } else if (m === 'flip') {
    o.rx += (1 - k) * PI * 2 * sg;
    o.s *= 1 - 0.25 * flo;
  } else {
    o.ry += flo * 1.4 * sg;
    o.rz += flo * 0.5 * sg;
    o.y += flo * 0.8 * sg;
  }
}

export interface TimelineDefinition {
  layouts: LayoutFn[];
  cameras: CameraFn[];
  delays: DelayFn[];
  durations: number[];
  totalScenes: number;
  groupSceneCount: number;
  spotlightSceneIndex: number;
  getTitle: (sceneIdx: number, covers: AlbumCover[]) => string;
  getSubtitle: (sceneIdx: number, covers: AlbumCover[]) => string;
}

export function buildTimeline(albumCount: number): TimelineDefinition {
  const N = albumCount;
  const D = SCENE_DURATION;
  const F = SPOTLIGHT_INDEX;

  const groupLayouts: LayoutFn[] = [
    // 0 WALL
    (i, t) =>
      makePose({
        x: ((i % 5) - 2) * 3.3,
        y: (0.5 - ((i / 5) | 0)) * 3,
        z: Math.sin(t * 1.3 + i) * 0.15,
        ry: Math.sin(t * 0.8 + i) * 0.06,
        lid: OPEN * wv(t, i, 1.7) * (1 - wv(t, i, 5, 0.8, 0.08)),
      }),
    // 1 ORBIT RING
    (i, t) => {
      const a = (i / N) * PI * 2 + t * 0.4;
      return makePose({
        x: 7 * Math.sin(a),
        y: Math.sin(a * 2 + t) * 0.5,
        z: 7 * Math.cos(a),
        ry: a,
        lid: OPEN * 0.4 * wv(t, i, 1.4, 1.2, 0.1),
      });
    },
    // 2 HELIX
    (i, t) => {
      const a = i * 0.7 + t * 0.4;
      return makePose({
        x: 4.5 * Math.sin(a),
        y: (i - 4.5) * 1.05,
        z: 4.5 * Math.cos(a),
        ry: a,
        lid: OPEN * wv(t, i, 1.4, 1, 0.2) * (1 - wv(t, i, 5, 0.8, 0.05)),
      });
    },
    // 3 FAN
    (i, t) => {
      const th = (i - 4.5) * 0.18 * seg(t, 0.3, 2.4);
      return makePose({
        x: 8.5 * Math.sin(th),
        y: -4.8 + 8.5 * Math.cos(th),
        z: i * 0.15,
        rz: -th,
        ry: Math.sin(t + i) * 0.05,
      });
    },
    // 4 FLY-THROUGH
    (i, t) => {
      const z = -i * 6.5;
      const d = tunnelZ(t) - z;
      return makePose({
        x: i % 2 ? 2.4 : -2.4,
        y: ((i % 3) - 1) * 0.8,
        z,
        ry: i % 2 ? -0.45 : 0.45,
        rz: i % 2 ? 0.12 : -0.12,
        lid: OPEN * (1 - cl((d - 1) / 9)),
      });
    },
    // 5 DOMINO CASCADE
    (i, t) => {
      const f = wv(t, i, 0.7, 1.3, 0.2);
      return makePose({
        x: (i - 4.5) * 3.1,
        y: Math.sin(f * PI) * 1.2,
        rx: PI * 2 * f,
        lid: OPEN * wv(t, i, 3.4, 1, 0.15) * (1 - wv(t, i, 5.2, 0.7, 0.06)),
      });
    },
    // 6 SPHERE
    (i, t) => {
      const yy = 1 - (2 * (i + 0.5)) / N;
      const rr = Math.sqrt(1 - yy * yy);
      const th = i * 2.399963 + t * 0.35;
      const dx = rr * Math.sin(th);
      const dz = rr * Math.cos(th);
      return makePose({
        x: 4.8 * dx,
        y: 4.8 * yy,
        z: 4.8 * dz,
        ry: Math.atan2(dx, dz),
        rx: -Math.asin(yy),
      });
    },
    // 7 SPOTLIGHT
    (i, t) => {
      if (i === F) {
        return makePose({
          x: 0,
          y: 0.2,
          z: 4.2,
          s: 1.3,
          ry: 0.25 * Math.sin(t * 0.8),
          lid: OPEN * seg(t, 1.6, 3),
        });
      }
      const k = i < F ? i : i - 1;
      const a = (k / 8 - 0.5) * 2.4;
      return makePose({
        x: 9 * Math.sin(a),
        y: -0.3 + Math.sin(k + t * 0.6) * 0.3,
        z: -10 + 9 * (1 - Math.cos(a)),
        ry: -a,
        s: 0.9,
      });
    },
    // 8 BURST
    (i, t) =>
      makePose({
        x: (R(i, 1) - 0.5) * 26,
        y: (R(i, 2) - 0.5) * 12,
        z: -14 + R(i, 3) * 16,
        rx: R(i, 4) * 6 + t * (R(i, 5) - 0.5) * 0.8,
        ry: R(i, 6) * 6 + t * (R(i, 7) - 0.5) * 0.8,
        rz: R(i, 8) * 2 - 1,
        lid: OPEN * (R(i, 9) > 0.5 ? 1 : 0.3) * wv(t, i, 1.5, 1, 0.1),
      }),
    // 9 COVER FLOW
    (i, t) => {
      const c = 4.5 + 3.6 * Math.sin(t * 0.75);
      const d = i - c;
      const sh = Math.max(-1, Math.min(1, d));
      return makePose({
        x: d * 1.5 + sh * 1.7,
        z: 3.2 - Math.min(Math.abs(d), 3) * 1.1,
        ry: -sh * 1.1,
        lid: OPEN * 0.85 * (1 - cl(Math.abs(d) * 2.2)),
      });
    },
    // 10 RAIN
    (i, t) => {
      const f = cl((t - 0.2 - i * 0.2) / 1.5);
      return makePose({
        x: ((i % 5) - 2) * 3.3 + (R(i, 1) - 0.5) * 0.5,
        y: (0.5 - ((i / 5) | 0)) * 3 + 15 * (1 - bo(f)),
        z: (R(i, 2) - 0.5) * 2,
        rz: (R(i, 3) - 0.5) * 0.15 + (R(i, 3) - 0.5) * 0.5 * (1 - f),
        ry: (R(i, 4) - 0.5) * 0.4,
        lid: OPEN * wv(t, i, 3.6, 1, 0.1) * (1 - wv(t, i, 5.4, 0.7, 0.06)),
      });
    },
    // 11 WAVE
    (i, t) => {
      const p = t * 2 + i * 0.6;
      return makePose({
        x: (i - 4.5) * 2.4,
        y: 2.2 * Math.sin(p),
        ry: 0.5 * Math.cos(p),
        rz: 0.25 * Math.cos(p),
        lid: OPEN * 0.55 * (0.5 + 0.5 * Math.sin(p - 1)) * seg(t, 1, 2),
      });
    },
    // 12 FINALE STAIRS
    (i, t) =>
      makePose({
        x: (i - 4.5) * 1.7,
        y: (i - 4.5) * 0.9,
        z: -i * 0.9,
        ry: -0.55,
        rz: -0.05,
        lid: OPEN * wv(t, i, 1.2, 1.2, 0.2) * (1 - wv(t, i, 5.2, 0.8, 0.05)),
      }),
  ];

  const groupCams: CameraFn[] = [
    (t) => [0, 0.3, 18 - 4 * seg(t, 0, D), 0, 0, 0, 40],
    (t) => [0, 1.5 + Math.sin(t * 0.4), 19 - 4 * seg(t, 0, D), 0, 0, 0, 40],
    (t) => [
      0,
      -5 + 10 * seg(t, 0.3, D - 0.3),
      17,
      0,
      (-5 + 10 * seg(t, 0.3, D - 0.3)) * 0.4,
      0,
      40,
    ],
    (t) => [0, 0.5, 16 - 3.5 * seg(t, 0, D), 0, 0.5, 0, 40],
    (t) => {
      const z = tunnelZ(t);
      return [
        Math.sin(t * 0.7) * 0.5,
        0.3,
        z,
        0,
        0,
        z - 12,
        42 + 12 * Math.sin(seg(t, 0.3, 5.9) * PI),
      ];
    },
    (t) => {
      const x = -10 + 20 * seg(t, 0.3, 5.8);
      return [x, 1, 14, x * 0.8, 0, 0, 40];
    },
    (t) => [Math.sin(t * 0.3) * 3, 0.8, 18 - 7 * seg(t, 0, D), 0, 0, 0, 40],
    (t) => [0.8 * Math.sin(t * 0.4), 0.4, 9.5 - 1.5 * seg(t, 0, D), 0, 0, 0, 40],
    (t) => [3 * Math.sin(t * 0.5), 1 + Math.cos(t * 0.4), 12 - 9 * seg(t, 0, D), 0, 0, -6, 40],
    (t) => [Math.sin(t * 0.3) * 1.5, 0.4, 13 - 1.5 * seg(t, 0, D), 0, 0, 0, 40],
    (t) => [0, 4 - 3.5 * seg(t, 0.3, 5), 17 - 3 * seg(t, 0, D), 0, 0, 0, 40],
    (t) => [Math.sin(t * 0.4) * 2, 0.5, 19, 0, 0, 0, 40],
    (t) => {
      const a = -0.8 + 1.6 * seg(t, 0, D);
      return [16 * Math.sin(a), 3.2, 16 * Math.cos(a), 0, 0, -2, 40];
    },
  ];

  const groupDelays: DelayFn[] = [
    (i) => i * 0.06,
    (i) => Math.abs(i - 4.5) * 0.09,
    (i) => (9 - i) * 0.06,
    (i) => R(i, 9) * 0.5,
    (i) => i * 0.05,
    (i) => Math.abs(i - 4.5) * 0.09,
    (i) => R(i, 9) * 0.5,
    (i) => i * 0.05,
    (i) => R(i, 7) * 0.4,
    (i) => Math.abs(i - 4.5) * 0.08,
    (i) => R(i, 9) * 0.3,
    (i) => i * 0.06,
    (i) => (9 - i) * 0.06,
  ];

  const groupNames = [
    'The Wall',
    'Orbit',
    'Helix',
    'The Fan',
    'Fly-through',
    'Cascade',
    'Sphere',
    'Spotlight',
    'Burst',
    'Cover Flow',
    'Rain',
    'Wave',
    'Finale',
  ];

  const groupSubs = [
    'Ten albums, one wall',
    'A ring of records in orbit',
    'A tower of sound',
    'Dealt like a hand of cards',
    'Straight through the stack',
    'Domino flip',
    'A planet of albums',
    '',
    'Everything at once',
    'Flip through the collection',
    'Albums falling into place',
    'A ripple of records',
    'Take a bow',
  ];

  // Archival spine-shelf intro (Kurosawa VHS-style): upright spines flanking a tilted featured hero case with peeking disc
  const introHero = F;
  const introShelfOrder = Array.from({ length: N }, (_, idx) => idx).filter(
    (idx) => idx !== introHero,
  );
  const introLeftCount = Math.floor(introShelfOrder.length / 2); // 4 on left, 5 on right

  const introLayout: LayoutFn = (i, t) => {
    if (i === introHero) {
      const enter = out3(cl((t - 0.15) / 1.5));
      const pull = seg(t, 1.0, 2.5);
      const discPeek = seg(t, 1.8, 3.2);
      return makePose({
        x: -0.18 * pull,
        y: -2.2 * (1 - enter) + Math.sin(t * 0.75) * 0.05 * pull,
        z: 0.2 + 2.35 * pull,
        rx: 0.03 * Math.sin(t * 0.6) * pull,
        ry: (PI / 2) * (1 - pull) - 0.06 * pull + Math.sin(t * 0.5) * 0.04 * pull,
        rz: 0.085 * pull,
        s: 1.12 + 0.14 * pull,
        dx: 0.98 * discPeek,
        dz: -0.04 * discPeek,
        dsp: -2.4 * discPeek,
      });
    }

    const pos = introShelfOrder.indexOf(i);
    const isLeft = pos < introLeftCount;
    const rankFromCenter = isLeft ? introLeftCount - 1 - pos : pos - introLeftCount;
    const spread = seg(t, 0.9, 2.3);
    const baseGap = isLeft ? 2.55 : 2.85; // extra breathing room on right for the peeking disc
    const spacing = 0.88;
    const xTarget = isLeft
      ? -(baseGap + rankFromCenter * spacing)
      : baseGap + rankFromCenter * spacing;
    const xClosed = (pos - (introShelfOrder.length - 1) / 2) * 0.72;
    const xPos = xClosed + (xTarget - xClosed) * spread;

    const enter = out3(cl((t - 0.25 - rankFromCenter * 0.12) / 1.6));
    return makePose({
      x: xPos + (isLeft ? -3.5 : 3.5) * (1 - enter),
      y: -1.4 * (1 - enter) + Math.sin(t * 0.65 + i * 0.7) * 0.03 * enter,
      z: -0.15 * rankFromCenter * 0.12,
      ry: PI / 2,
      s: 1.14,
    });
  };

  const introCam: CameraFn = (t) => [
    0,
    0.05,
    11.6 - 1.1 * seg(t, 0, 8),
    0,
    0,
    0.8,
    38,
  ];

  const individualLayouts: LayoutFn[] = INDIVIDUAL_STYLES.map((sty, f) => (i, t, prev) => {
    if (i !== f) return { ...prev, s: 0.0001 };
    const p = makePose({ s: 1.3 });
    sty(t, p);
    const E = ENTER_OFFSETS[f];
    const X = EXIT_OFFSETS[f];
    const lin = cl(t / 1.3);
    const e = E.b ? bo(lin) : out3(lin);
    const inv = 1 - e;
    const x3 = Math.pow(cl((t - (INDIVIDUAL_DURATION - 1)) / 1), 3);
    const g = (k: 'x' | 'y' | 'z' | 'rx' | 'ry') => (E[k] || 0) * inv + (X[k] || 0) * x3;
    p.x += g('x');
    p.y += g('y');
    p.z += g('z');
    p.rx += g('rx');
    p.ry += g('ry');
    p.s *= (1 + ((E.s || 1) - 1) * inv) * (1 + ((X.s || 1) - 1) * x3);
    p.hard = true;
    return p;
  });

  const otherIndices = Array.from({ length: N }, (_, i) => i).filter(
    (i) => !(PODIUM_RANK as readonly number[]).includes(i),
  );

  const podiumLayout: LayoutFn = (i, t) => {
    const r = (PODIUM_RANK as readonly number[]).indexOf(i);
    const k = otherIndices.indexOf(i);
    const f0 = r >= 0 ? [2.8, 2.1, 1.5][r] : 0.2 + k * 0.12;
    const f = cl((t - f0) / 1.5);
    const drop = 16 * (1 - bo(f));
    const wob = (R(i, 3) - 0.5) * 0.3 * (1 - f);
    const sw = Math.sin(t * 0.8 + i) * 0.04 * f;
    if (r >= 0) {
      const o = r === 0 ? seg(t, 6.3, 7.6) : 0;
      const lid =
        r === 0 ? seg(t, 5, 6.5) : seg(t, 4.2 + r * 0.5, 5.4 + r * 0.5) * 0.6;
      const big = r === 0 ? 1.15 : 1;
      return makePose({
        x: PODIUM_X[r],
        y: PODIUM_Y + PODIUM_H[r] + 1.25 * big + drop,
        z: 0.3 + (r === 0 ? 0.2 : 0),
        s: big,
        ry: [0, 0.14, -0.14][r] + sw,
        rz: wob,
        lid: OPEN * lid,
        dx: 1.2 * o,
        dz: 1.8 * o,
        dsp: -8 * o,
        hard: true,
      });
    }
    const d = k - 3;
    return makePose({
      x: d * 3.3,
      y: 2.7 - 0.12 * d * d + drop,
      z: -5 + 0.3 * d * d,
      ry: -d * 0.14 + sw,
      rz: wob,
      s: 1,
      hard: true,
    });
  };

  const podiumCam: CameraFn = (t) => [
    Math.sin(t * 0.3) * 3,
    1 + 0.3 * Math.sin(t * 0.4),
    18 - 3 * seg(t, 0, 11),
    0,
    -0.4,
    0,
    40,
  ];

  const groupSceneCount = groupLayouts.length; // 13
  const layouts: LayoutFn[] = [introLayout, ...groupLayouts, ...individualLayouts, podiumLayout];
  const cameras: CameraFn[] = [introCam, ...groupCams, ...INDIVIDUAL_CAMS, podiumCam];
  const delays: DelayFn[] = [
    (i) => i * 0.4,
    ...groupDelays,
    ...INDIVIDUAL_STYLES.map((_, f) => (i: number) => ((i - f + 10) % 10) * 0.05),
    () => 0,
  ];
  const totalScenes = 1 + groupSceneCount + 11; // 25
  const durations = [
    8,
    ...Array<number>(groupSceneCount).fill(D),
    ...Array<number>(10).fill(INDIVIDUAL_DURATION),
    11,
  ];
  const spotlightSceneIndex = groupSceneCount > 7 ? 7 : 0;

  const getTitle = (sceneIdx: number, covers: AlbumCover[]): string => {
    if (sceneIdx === totalScenes - 1) return 'The Podium';
    if (sceneIdx === 0) return 'Album Showcase';
    if (sceneIdx <= groupSceneCount) return groupNames[sceneIdx - 1];
    return covers[sceneIdx - 1 - groupSceneCount]?.title ?? '';
  };

  const getSubtitle = (sceneIdx: number, covers: AlbumCover[]): string => {
    if (sceneIdx === totalScenes - 1) return `Gold · ${covers[F]?.title ?? ''}`;
    if (sceneIdx === 0) return '';
    if (sceneIdx <= groupSceneCount) {
      if (sceneIdx - 1 === spotlightSceneIndex) {
        return `${covers[F]?.title ?? ''} — ${covers[F]?.artist ?? ''}`;
      }
      return groupSubs[sceneIdx - 1];
    }
    return covers[sceneIdx - 1 - groupSceneCount]?.artist ?? '';
  };

  return {
    layouts,
    cameras,
    delays,
    durations,
    totalScenes,
    groupSceneCount,
    spotlightSceneIndex,
    getTitle,
    getSubtitle,
  };
}

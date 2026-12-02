import type { CasePose, PoseKey } from '../types/showcase';

export const PI = Math.PI;
export const OPEN = -PI * 0.72;

export const POSE_KEYS: PoseKey[] = [
  'x',
  'y',
  'z',
  'rx',
  'ry',
  'rz',
  'lid',
  's',
  'dx',
  'dz',
  'ex',
  'dsp',
];

export const cl = (v: number): number => Math.max(0, Math.min(1, v));

export const clampv = (v: number, a: number, b: number): number =>
  Math.max(a, Math.min(b, v));

export const ioc = (x: number): number =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

export const out3 = (x: number): number => 1 - Math.pow(1 - x, 3);

export const bo = (x: number): number => {
  const n = 7.5625;
  const d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) {
    const t = x - 1.5 / d;
    return n * t * t + 0.75;
  }
  if (x < 2.5 / d) {
    const t = x - 2.25 / d;
    return n * t * t + 0.9375;
  }
  const t = x - 2.625 / d;
  return n * t * t + 0.984375;
};

export const seg = (t: number, a: number, b: number): number =>
  ioc(cl((t - a) / (b - a)));

export const wv = (t: number, i: number, a: number, d = 1.1, g = 0.12): number =>
  seg(t - i * g, a, a + d);

export const R = (i: number, k: number): number => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export const makePose = (o: Partial<CasePose> = {}): CasePose => ({
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0,
  lid: 0,
  s: 1,
  dx: 0,
  dz: 0,
  ex: 0,
  dsp: 0,
  ...o,
});

export const pad = (n: number): string => String(n).padStart(2, '0');

import type * as THREE from 'three';

export interface AlbumCover {
  title: string;
  artist: string;
  src: string;
}

export type ImageSource = HTMLImageElement | HTMLCanvasElement;

export interface CasePose {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  lid: number;
  s: number;
  dx: number;
  dz: number;
  ex: number;
  dsp: number;
  hard?: boolean;
}

export type PoseKey =
  | 'x'
  | 'y'
  | 'z'
  | 'rx'
  | 'ry'
  | 'rz'
  | 'lid'
  | 's'
  | 'dx'
  | 'dz'
  | 'ex'
  | 'dsp';

/** [posX, posY, posZ, lookX, lookY, lookZ, fov] */
export type CameraPose = [number, number, number, number, number, number, number];

export type FxKind = 'dip' | 'flash' | 'iris' | 'wipe' | null;
export type MotionKind = 'morph' | 'spiral' | 'flip' | 'implode' | 'burst' | 'drop';
export type CameraKickKind = 'smooth' | 'punch' | 'whip';

export interface TransitionConfig {
  fx: FxKind;
  m: MotionKind;
  cam: CameraKickKind;
  instant?: boolean;
}

export type ShowcaseMode = 'show' | 'browse';

export interface JewelCaseObject {
  root: THREE.Group;
  pivot: THREE.Group;
  disc: THREE.Group;
  backG: THREE.Group;
  trayG: THREE.Group;
  spineG: THREE.Group;
  card: THREE.Mesh;
  lbl: THREE.Mesh;
  top: THREE.Mesh;
  booklet: THREE.Mesh;
}

export interface CaseMaterialSet {
  booklet: THREE.MeshPhysicalMaterial;
  discTop: THREE.MeshPhysicalMaterial;
  back: THREE.MeshPhysicalMaterial;
  spine: THREE.MeshPhysicalMaterial;
}

export interface SavedAlbumSet {
  v: number;
  wm?: string;
  albums: Array<{
    title: string;
    artist: string;
    img?: string;
  }>;
}

export interface ShowcaseState {
  ready: boolean;
  mode: ShowcaseMode;
  inIntro: boolean;
  introKey: number;
  sceneIndex: number;
  totalScenes: number;
  groupSceneCount: number;
  paused: boolean;
  sceneNumberLabel: string;
  sceneTitle: string;
  sceneSubtitle: string;
  infoKey: number;
  infoFadedOut: boolean;
  muted: boolean;
  whooshName: string;
  recording: boolean;
  recordLabel: string;
  browseSelected: number;
  watermarkText: string;
  watermarkVisible: boolean;
  coversVersion: number;
}

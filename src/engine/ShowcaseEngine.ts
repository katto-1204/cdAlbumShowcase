import * as THREE from 'three';
import type {
  AlbumCover,
  CameraPose,
  CaseMaterialSet,
  CasePose,
  FxKind,
  ImageSource,
  JewelCaseObject,
  SavedAlbumSet,
  ShowcaseMode,
  ShowcaseState,
  TransitionConfig,
} from '../types/showcase';
import { AudioEngine } from './audio';
import {
  BROWSE_TRANSITIONS,
  PODIUM_H,
  PODIUM_X,
  PODIUM_Y,
  SCENE_TRANSITIONS,
  TRANSITION_DURATION,
  applyTransitionPath,
  buildTimeline,
  type TimelineDefinition,
} from './choreography';
import {
  CASE_DP,
  createCanvas,
  createCaseMaterials,
  createJewelCase,
  createPodium,
  createSharedCaseResources,
  disposeCaseMaterials,
  loadImage,
  readImageFile,
  toSquareCanvas,
  type SharedCaseResources,
} from './jewelCase';
import { OPEN, PI, POSE_KEYS, cl, clampv, ioc, makePose, pad } from './math';
import { ShowcaseRecorder } from './recorder';
import { createSceneBundle, type SceneBundle } from './sceneSetup';

export interface EngineCallbacks {
  onStateChange: (state: ShowcaseState) => void;
  onProgressUpdate: (sceneIdx: number, pct: number) => void;
  getFxElement: () => HTMLDivElement | null;
}

export class ShowcaseEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  private readonly audio = new AudioEngine();
  private readonly covers: AlbumCover[];
  private readonly timeline: TimelineDefinition;

  private imgs: ImageSource[] = [];
  private bundle: SceneBundle | null = null;
  private sharedRes: SharedCaseResources | null = null;
  private sets: CaseMaterialSet[] = [];
  private cases: JewelCaseObject[] = [];
  private podG: THREE.Group | null = null;
  private recorder: ShowcaseRecorder | null = null;
  private rootIdx = new Map<THREE.Object3D, number>();

  private rafId = 0;
  private disposed = false;
  private ready = false;

  // Timeline & playback state
  private clock = new THREE.Clock();
  private spin = 0;
  private zf = 1;
  private podK = 0;
  private idx = 0;
  private t = 0;
  private paused = false;
  private busy = false;
  private mode: ShowcaseMode = 'show';
  private inIntro = true;
  private introKey = 1;
  private infoKey = 1;
  private infoFadedOut = false;
  private infoTimer: number | null = null;

  // Pose interpolation snapshots
  private snap: CasePose[] = [];
  private last: CasePose[] = [];
  private snapCam: CameraPose = [0, 0, 16, 0, 0, 0, 40];
  private lastCam: CameraPose = [0, 0, 16, 0, 0, 0, 40];
  private curTX: TransitionConfig = { ...SCENE_TRANSITIONS[1], instant: true };
  private browseTX: TransitionConfig = { fx: null, m: 'morph', cam: 'smooth' };
  private lastBrowseTx = -1;

  // Mouse parallax
  private pmx = 0;
  private pmy = 0;
  private mx = 0;
  private my = 0;

  // Browse interaction state
  private sel = -1;
  private hover = -1;
  private tux = 0.1;
  private tuy = -0.35;
  private ux = 0.1;
  private uy = -0.35;
  private bLid = 0;
  private bLidT = 0;
  private bDisc = 0;
  private bDiscT = 0;
  private zoomT = 9.5;
  private zoomD = 9.5;
  private autoRotate = true;
  private drag: { x: number; y: number; sx: number; sy: number } | null = null;
  private swipeStart: { x: number; y: number } | null = null;
  private readonly ray = new THREE.Raycaster();
  private readonly ptr = new THREE.Vector2();

  // Watermark & recording state
  private watermarkText = 'KATTOJSX';
  private watermarkVisible = true;
  private recording = false;
  private recordLabel = '● Rec';
  private coversVersion = 0;

  // Bound listeners for cleanup
  private readonly onResizeBound: () => void;
  private readonly onGlobalPointerMoveBound: (e: PointerEvent) => void;
  private readonly onGlobalPointerDownBound: (e: PointerEvent) => void;
  private readonly onGlobalPointerUpBound: (e: PointerEvent) => void;
  private readonly onAudioUnlockBound: () => void;
  private readonly onCanvasPointerDownBound: (e: PointerEvent) => void;
  private readonly onCanvasPointerMoveBound: (e: PointerEvent) => void;
  private readonly onCanvasPointerUpBound: (e: PointerEvent) => void;
  private readonly onCanvasWheelBound: (e: WheelEvent) => void;

  constructor(
    container: HTMLElement,
    initialCovers: AlbumCover[],
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.covers = initialCovers.map((c) => ({ ...c }));
    this.callbacks = callbacks;
    this.timeline = buildTimeline(this.covers.length);

    try {
      this.watermarkText = localStorage.getItem('wmText') ?? this.watermarkText;
      if (localStorage.getItem('wmOn') === '0') {
        this.watermarkVisible = false;
      }
    } catch {
      // ignore storage errors
    }

    this.onResizeBound = () => this.handleResize();
    this.onGlobalPointerMoveBound = (e) => {
      this.pmx = (e.clientX / window.innerWidth) * 2 - 1;
      this.pmy = (e.clientY / window.innerHeight) * 2 - 1;
    };
    this.onGlobalPointerDownBound = (e) => {
      this.swipeStart =
        e.pointerType === 'touch' &&
        this.mode === 'show' &&
        !(e.target as Element | null)?.closest('button')
          ? { x: e.clientX, y: e.clientY }
          : null;
    };
    this.onGlobalPointerUpBound = (e) => {
      if (!this.swipeStart) return;
      const dx = e.clientX - this.swipeStart.x;
      const dy = e.clientY - this.swipeStart.y;
      this.swipeStart = null;
      if (this.inIntro || this.busy) return;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (dx < 0) this.go(this.idx + 1);
        else this.prev();
      }
    };
    this.onAudioUnlockBound = () => this.audio.init();
    this.onCanvasPointerDownBound = (e) => this.handleCanvasPointerDown(e);
    this.onCanvasPointerMoveBound = (e) => this.handleCanvasPointerMove(e);
    this.onCanvasPointerUpBound = (e) => this.handleCanvasPointerUp(e);
    this.onCanvasWheelBound = (e) => this.handleCanvasWheel(e);

    void this.init();
  }

  getCovers(): readonly AlbumCover[] {
    return this.covers;
  }

  getImage(index: number): ImageSource | undefined {
    return this.imgs[index];
  }

  getState(): ShowcaseState {
    const i = this.idx;
    const S = this.timeline.totalScenes;
    const NG = this.timeline.groupSceneCount;
    const sceneNumberLabel = i
      ? `${pad(i)} / ${pad(S - 1)}  ·  ${
          i <= NG ? 'GROUP' : i === S - 1 ? 'FINALE' : 'SHOWCASE'
        }`
      : '';

    return {
      ready: this.ready,
      mode: this.mode,
      inIntro: this.inIntro,
      introKey: this.introKey,
      sceneIndex: this.idx,
      totalScenes: S,
      groupSceneCount: NG,
      paused: this.paused,
      sceneNumberLabel,
      sceneTitle: this.timeline.getTitle(i, this.covers),
      sceneSubtitle: this.timeline.getSubtitle(i, this.covers),
      infoKey: this.infoKey,
      infoFadedOut: this.infoFadedOut,
      muted: this.audio.isMuted(),
      whooshName: this.audio.getWhooshName(),
      recording: this.recording,
      recordLabel: this.recordLabel,
      browseSelected: this.sel,
      watermarkText: this.watermarkText,
      watermarkVisible: this.watermarkVisible,
      coversVersion: this.coversVersion,
    };
  }

  // ---------- public controls ----------

  go(targetIdx: number): void {
    if (!this.ready || this.busy) return;
    const S = this.timeline.totalScenes;
    const ni = targetIdx >= S ? 1 : targetIdx;
    const kind = this.mode === 'show' && SCENE_TRANSITIONS[ni] ? SCENE_TRANSITIONS[ni].fx : null;
    if (!kind) {
      this.doGo(ni, false);
      return;
    }
    this.busy = true;
    void this.runFx(kind, () => this.doGo(ni, true)).then(() => {
      this.busy = false;
    });
  }

  next(): void {
    this.go(this.idx + 1);
  }

  prev(): void {
    this.go(this.idx <= 1 ? this.timeline.totalScenes - 1 : this.idx - 1);
  }

  togglePause(): void {
    this.paused = !this.paused;
    this.emitState();
  }

  setPaused(value: boolean): void {
    this.paused = value;
    this.emitState();
  }

  isPaused(): boolean {
    return this.paused;
  }

  restartIntro(): void {
    if (!this.ready || this.busy || this.inIntro) return;
    this.busy = true;
    void this.runFx('dip', () => {
      if (this.mode === 'browse') {
        this.mode = 'show';
        if (this.bundle) this.bundle.renderer.domElement.style.cursor = '';
      }
      this.paused = false;
      this.inIntro = true;
      this.introKey += 1;
      this.doGo(0, true);
    }).then(() => {
      this.busy = false;
    });
  }

  enterBrowse(): void {
    if (!this.ready) return;
    if (this.idx === 0) this.go(1);
    this.mode = 'browse';
    this.selectAlbum(-1, true);
  }

  exitBrowse(): void {
    if (!this.ready) return;
    this.mode = 'show';
    if (this.bundle) this.bundle.renderer.domElement.style.cursor = '';
    this.go(Math.max(this.idx, 1));
  }

  toggleBrowse(): void {
    if (this.mode === 'browse') this.exitBrowse();
    else this.enterBrowse();
  }

  selectAlbum(targetSel: number, plain = false): void {
    if (!this.ready) return;
    if (plain) {
      this.browseTX = { fx: null, m: 'morph', cam: 'smooth' };
      this.doSel(targetSel);
      return;
    }
    const pool = BROWSE_TRANSITIONS.map((_, i) => i).filter(
      (i) => i !== this.lastBrowseTx && !(this.busy && BROWSE_TRANSITIONS[i].fx),
    );
    const bi = pool[(Math.random() * pool.length) | 0];
    this.lastBrowseTx = bi;
    const v = BROWSE_TRANSITIONS[bi];
    if (v.fx) {
      this.busy = true;
      void this.runFx(v.fx, () => {
        this.browseTX = { ...v, instant: true };
        this.doSel(targetSel);
      }).then(() => {
        this.busy = false;
      });
    } else {
      this.browseTX = v;
      this.doSel(targetSel);
    }
  }

  stepBrowseAlbum(delta: number): void {
    const N = this.covers.length;
    const nextSel =
      this.sel < 0 ? (delta > 0 ? 0 : N - 1) : (this.sel + delta + N) % N;
    this.selectAlbum(nextSel);
  }

  toggleLid(): void {
    if (this.sel < 0) return;
    this.bLidT = this.bLidT ? 0 : OPEN;
    this.audio.playClick();
    if (!this.bLidT) this.bDiscT = 0;
  }

  toggleMute(): void {
    this.audio.toggleMute();
    this.emitState();
  }

  cycleWhoosh(): void {
    this.audio.cycleWhoosh();
    this.emitState();
  }

  toggleRecord(): void {
    this.recorder?.toggle();
  }

  takeScreenshot(): void {
    this.recorder?.takeScreenshot();
  }

  updateAlbumMeta(index: number, title: string, artist: string): void {
    if (!this.covers[index]) return;
    this.covers[index].title = title;
    this.covers[index].artist = artist;
    this.rebuildCase(index);
    this.coversVersion += 1;
    this.emitState();
  }

  async replaceCoverFile(index: number, file: File): Promise<void> {
    try {
      const img = await readImageFile(file);
      this.imgs[index] = toSquareCanvas(img);
      this.rebuildCase(index);
      this.coversVersion += 1;
      this.emitState();
    } catch (e) {
      console.error(e);
    }
  }

  async uploadMultipleCovers(files: FileList | File[]): Promise<void> {
    const list = Array.from(files).slice(0, this.covers.length);
    for (let j = 0; j < list.length; j++) {
      this.covers[j].title = list[j].name
        .replace(/\.[^.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .slice(0, 28);
      this.covers[j].artist = '';
      await this.replaceCoverFile(j, list[j]);
    }
  }

  exportAlbumSet(): void {
    const out: SavedAlbumSet = {
      v: 1,
      wm: this.watermarkText,
      albums: this.covers.map((m, i) => {
        const c = createCanvas(768);
        const x = c.getContext('2d')!;
        if (this.imgs[i]) x.drawImage(this.imgs[i], 0, 0, 768, 768);
        return {
          title: m.title,
          artist: m.artist,
          img: c.toDataURL('image/jpeg', 0.88),
        };
      }),
    };
    const a = document.createElement('a');
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(out)], { type: 'application/json' }),
    );
    a.href = url;
    a.download = 'album-showcase-set.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async importAlbumSet(file: File): Promise<void> {
    const data = JSON.parse(await file.text()) as SavedAlbumSet;
    const albums = data.albums || [];
    for (let i = 0; i < Math.min(albums.length, this.covers.length); i++) {
      this.covers[i].title = String(albums[i].title || '').slice(0, 28);
      this.covers[i].artist = String(albums[i].artist || '').slice(0, 28);
      if (albums[i].img) {
        this.imgs[i] = toSquareCanvas(await loadImage(albums[i].img!));
      }
      this.rebuildCase(i);
    }
    if (typeof data.wm === 'string') {
      this.setWatermarkText(data.wm.slice(0, 24));
    }
    this.coversVersion += 1;
    this.emitState();
  }

  setWatermarkText(text: string): void {
    this.watermarkText = text.slice(0, 24);
    this.bundle?.watermark.drawText(this.watermarkText);
    try {
      localStorage.setItem('wmText', this.watermarkText);
    } catch {
      // ignore storage errors
    }
    this.emitState();
  }

  setWatermarkVisible(visible: boolean): void {
    this.watermarkVisible = visible;
    this.bundle?.watermark.setVisible(visible);
    try {
      localStorage.setItem('wmOn', visible ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    this.emitState();
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    if (this.infoTimer !== null) window.clearTimeout(this.infoTimer);

    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('pointermove', this.onGlobalPointerMoveBound);
    window.removeEventListener('pointerdown', this.onGlobalPointerDownBound);
    window.removeEventListener('pointerup', this.onGlobalPointerUpBound);
    window.removeEventListener('pointerdown', this.onAudioUnlockBound, true);
    window.removeEventListener('keydown', this.onAudioUnlockBound, true);

    if (this.bundle) {
      const cvEl = this.bundle.renderer.domElement;
      cvEl.removeEventListener('pointerdown', this.onCanvasPointerDownBound);
      cvEl.removeEventListener('pointermove', this.onCanvasPointerMoveBound);
      cvEl.removeEventListener('pointerup', this.onCanvasPointerUpBound);
      cvEl.removeEventListener('wheel', this.onCanvasWheelBound);
    }

    this.recorder?.dispose();
    this.sets.forEach(disposeCaseMaterials);
    this.sharedRes?.dispose();
    this.bundle?.dispose();
    this.audio.dispose();
  }

  // ---------- internal lifecycle ----------

  private async init(): Promise<void> {
    this.imgs = await Promise.all(this.covers.map((c) => loadImage(c.src)));
    if (this.disposed) return;

    await Promise.race([
      Promise.all([
        ...['500', '700', '900'].map((w) => document.fonts.load(`${w} 40px Satoshi`)),
        document.fonts.load('700 84px "Brier Sans"'),
      ]),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]).catch(() => {});

    if (this.disposed) return;

    this.bundle = createSceneBundle(this.container);
    this.sharedRes = createSharedCaseResources();
    this.sets = this.covers.map((c, i) =>
      createCaseMaterials(c, this.imgs[i], this.bundle!.anisotropy),
    );
    this.cases = this.sets.map((s) =>
      createJewelCase(s, this.sharedRes!, this.bundle!.scene),
    );
    this.rootIdx = new Map(this.cases.map((c, i) => [c.root, i]));

    this.podG = createPodium(
      this.bundle.scene,
      this.sharedRes.edgeMat,
      PODIUM_X,
      PODIUM_H,
      PODIUM_Y,
    );

    this.bundle.watermark.drawText(this.watermarkText);
    this.bundle.watermark.setVisible(this.watermarkVisible);

    this.recorder = new ShowcaseRecorder(
      this.bundle.renderer,
      this.bundle.scene,
      this.bundle.camera,
      this.audio,
      {
        onStatusChange: (recording, label) => {
          this.recording = recording;
          this.recordLabel = label;
          this.emitState();
        },
        onStartAutoIntro: () => this.restartIntro(),
      },
    );

    const dummyPrev = makePose();
    this.snap = this.cases.map((_, i) => this.timeline.layouts[0](i, 0, dummyPrev));
    this.last = this.snap;
    this.snapCam = this.timeline.cameras[0](0);
    this.lastCam = this.snapCam;

    this.handleResize();
    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('pointermove', this.onGlobalPointerMoveBound);
    window.addEventListener('pointerdown', this.onGlobalPointerDownBound);
    window.addEventListener('pointerup', this.onGlobalPointerUpBound);
    window.addEventListener('pointerdown', this.onAudioUnlockBound, {
      once: true,
      capture: true,
    });
    window.addEventListener('keydown', this.onAudioUnlockBound, {
      once: true,
      capture: true,
    });

    const cvEl = this.bundle.renderer.domElement;
    cvEl.addEventListener('pointerdown', this.onCanvasPointerDownBound);
    cvEl.addEventListener('pointermove', this.onCanvasPointerMoveBound);
    cvEl.addEventListener('pointerup', this.onCanvasPointerUpBound);
    cvEl.addEventListener('wheel', this.onCanvasWheelBound, { passive: false });

    this.ready = true;
    this.clock.start();
    this.showScene(0);
    this.loop();
  }

  private handleResize(): void {
    if (!this.bundle) return;
    const aspect = window.innerWidth / window.innerHeight;
    this.bundle.camera.aspect = aspect;
    this.bundle.camera.updateProjectionMatrix();
    this.bundle.renderer.setSize(window.innerWidth, window.innerHeight);
    this.zf = Math.min(2.4, Math.max(1, 1.78 / aspect));
  }

  private rebuildCase(i: number): void {
    if (!this.bundle || !this.sets[i] || !this.cases[i]) return;
    const old = this.sets[i];
    const nextSet = createCaseMaterials(
      this.covers[i],
      this.imgs[i],
      this.bundle.anisotropy,
    );
    this.sets[i] = nextSet;
    const c = this.cases[i];
    c.booklet.material = nextSet.booklet;
    c.top.material = nextSet.discTop;
    c.card.material = nextSet.back;
    c.lbl.material = nextSet.spine;
    disposeCaseMaterials(old);
  }

  private doGo(i: number, instant: boolean): void {
    this.audio.playWhoosh();
    this.idx = i >= this.timeline.totalScenes ? 1 : i;
    this.t = 0;
    this.snap = this.last;
    this.snapCam = this.lastCam;
    this.curTX = { ...SCENE_TRANSITIONS[this.idx], instant };
    if (this.idx > 0 && this.inIntro) {
      this.inIntro = false;
    }
    this.showScene(this.idx);
  }

  private showScene(i: number): void {
    this.infoKey += 1;
    this.infoFadedOut = false;
    if (this.infoTimer !== null) {
      window.clearTimeout(this.infoTimer);
      this.infoTimer = null;
    }
    const NG = this.timeline.groupSceneCount;
    const S = this.timeline.totalScenes;
    if (i > NG && i < S - 1) {
      this.infoTimer = window.setTimeout(() => {
        this.infoFadedOut = true;
        this.emitState();
      }, 3100);
    }
    this.emitState();
  }

  private doSel(s: number): void {
    this.audio.playWhoosh();
    this.sel = s;
    this.t = 0;
    this.snap = this.last;
    this.snapCam = this.lastCam;
    this.tux = 0.1;
    this.ux = 0.1;
    this.tuy = -0.35;
    this.uy = -0.35;
    this.bLid = 0;
    this.bLidT = 0;
    this.bDisc = 0;
    this.bDiscT = 0;
    this.zoomT = 9.5;
    this.zoomD = 9.5;
    this.autoRotate = true;
    this.hover = -1;
    if (this.bundle) {
      this.bundle.renderer.domElement.style.cursor = s < 0 ? 'default' : 'grab';
    }
    this.emitState();
  }

  private browseLayout(i: number, prev: CasePose): CasePose {
    if (this.sel < 0) {
      const h = i === this.hover ? 1 : 0;
      return makePose({
        x: ((i % 5) - 2) * 3.3,
        y: (0.5 - ((i / 5) | 0)) * 3 + 0.12 * h,
        ry: Math.sin(this.clock.elapsedTime * 0.8 + i) * 0.06,
        s: 1 + 0.07 * h,
      });
    }
    if (i !== this.sel) return { ...prev, s: 0.0001 };
    const ds = this.bDisc * this.bDisc * (3 - 2 * this.bDisc);
    return makePose({
      s: 1.3,
      x: 1.2 * (this.bLid / OPEN),
      y: 0.1,
      rx: this.ux,
      ry: this.uy,
      lid: this.bLid,
      dx: 1.9 * ds,
      dz: 1.5 * ds,
      dsp: -8 * this.bDisc,
    });
  }

  private browseCamera(): CameraPose {
    return this.sel < 0 ? [0, 0.3, 14, 0, 0, 0, 40] : [0, 0.3, this.zoomD, 0, 0, 0, 40];
  }

  private stepBrowse(dt: number): void {
    if (this.autoRotate && !this.drag) this.tuy += dt * 0.35;
    const f = Math.min(1, dt * 9);
    this.ux += (this.tux - this.ux) * f;
    this.uy += (this.tuy - this.uy) * f;
    this.bDisc += (this.bDiscT - this.bDisc) * Math.min(1, dt * 3.5);
    this.bLid += (this.bLidT - this.bLid) * Math.min(1, dt * 5);
    this.zoomD += (this.zoomT - this.zoomD) * Math.min(1, dt * 6);
  }

  private pickCase(e: PointerEvent): number {
    if (!this.bundle) return -1;
    this.ptr.set(
      (e.clientX / window.innerWidth) * 2 - 1,
      -(e.clientY / window.innerHeight) * 2 + 1,
    );
    this.ray.setFromCamera(this.ptr, this.bundle.camera);
    const targets =
      this.sel < 0 ? this.cases.map((c) => c.root) : [this.cases[this.sel].root];
    const hit = this.ray.intersectObjects(targets, true)[0];
    if (!hit) return -1;
    let obj: THREE.Object3D | null = hit.object;
    while (obj && !this.rootIdx.has(obj)) obj = obj.parent;
    return obj ? (this.rootIdx.get(obj) ?? -1) : -1;
  }

  private handleCanvasPointerDown(e: PointerEvent): void {
    if (this.mode !== 'browse' || !this.bundle) return;
    this.drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY };
    this.bundle.renderer.domElement.setPointerCapture(e.pointerId);
    if (this.sel >= 0) this.bundle.renderer.domElement.style.cursor = 'grabbing';
  }

  private handleCanvasPointerMove(e: PointerEvent): void {
    if (this.mode !== 'browse' || !this.bundle) return;
    if (this.drag) {
      if (this.sel >= 0) {
        this.tuy += (e.clientX - this.drag.x) * 0.012;
        this.tux = clampv(this.tux + (e.clientY - this.drag.y) * 0.008, -1.2, 1.2);
        this.autoRotate = false;
      }
      this.drag.x = e.clientX;
      this.drag.y = e.clientY;
    } else if (this.sel < 0) {
      this.hover = this.pickCase(e);
      this.bundle.renderer.domElement.style.cursor =
        this.hover >= 0 ? 'pointer' : 'default';
    }
  }

  private handleCanvasPointerUp(e: PointerEvent): void {
    if (this.mode !== 'browse' || !this.drag || !this.bundle) return;
    const moved = Math.hypot(e.clientX - this.drag.sx, e.clientY - this.drag.sy);
    this.drag = null;
    if (this.sel >= 0) this.bundle.renderer.domElement.style.cursor = 'grab';
    if (moved < 6) {
      const h = this.pickCase(e);
      if (this.sel < 0) {
        if (h >= 0) this.selectAlbum(h);
      } else if (h === this.sel) {
        const isOpen =
          this.bLidT !== 0 && Math.abs(this.bLid) > Math.abs(OPEN) * 0.6;
        if (isOpen && this.ray.intersectObject(this.cases[this.sel].disc, true).length) {
          this.bDiscT = this.bDiscT ? 0 : 1;
          this.audio.playClick();
        } else {
          this.toggleLid();
        }
      }
    }
  }

  private handleCanvasWheel(e: WheelEvent): void {
    if (this.mode !== 'browse' || this.sel < 0) return;
    e.preventDefault();
    this.zoomT = clampv(this.zoomT + e.deltaY * 0.008, 5, 16);
  }

  private async runFx(kind: Exclude<FxKind, null>, doSwitch: () => void): Promise<void> {
    const fx = this.callbacks.getFxElement();
    if (!fx) {
      doSwitch();
      return;
    }

    const tween = (ms: number, fn: (p: number) => void): Promise<void> =>
      new Promise((resolve) => {
        const start = performance.now();
        const tick = () => {
          const p = Math.min(1, (performance.now() - start) / ms);
          fn(p);
          if (p < 1) requestAnimationFrame(tick);
          else resolve();
        };
        tick();
      });

    const setRadius = (r: number) => {
      const mask = `radial-gradient(circle at 50% 50%, transparent ${r}vmax, #000 calc(${r}vmax + 2px))`;
      fx.style.webkitMaskImage = mask;
      fx.style.maskImage = mask;
    };

    fx.style.cssText = '';
    if (kind === 'dip') {
      await tween(380, (p) => {
        fx.style.opacity = String(ioc(p));
      });
      doSwitch();
      await tween(750, (p) => {
        fx.style.opacity = String(1 - ioc(p));
      });
    } else if (kind === 'flash') {
      fx.style.background = '#fff';
      await tween(150, (p) => {
        fx.style.opacity = String(p);
      });
      doSwitch();
      await tween(900, (p) => {
        fx.style.opacity = String(Math.pow(1 - p, 2));
      });
    } else if (kind === 'iris') {
      fx.style.opacity = '1';
      setRadius(75);
      await tween(480, (p) => setRadius(75 * (1 - ioc(p))));
      doSwitch();
      await tween(600, (p) => setRadius(75 * ioc(p)));
    } else if (kind === 'wipe') {
      fx.style.opacity = '1';
      await tween(420, (p) => {
        fx.style.transform = `translateX(${-100 + 100 * ioc(p)}%)`;
      });
      doSwitch();
      await tween(520, (p) => {
        fx.style.transform = `translateX(${100 * ioc(p)}%)`;
      });
    }
    fx.style.cssText = '';
  }

  private emitState(): void {
    if (!this.disposed) {
      this.callbacks.onStateChange(this.getState());
    }
  }

  private loop = (): void => {
    if (this.disposed || !this.bundle) return;
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const now = this.clock.elapsedTime;
    const { renderer, scene, camera, watermark } = this.bundle;

    if (this.mode === 'browse') {
      this.t += dt;
      this.stepBrowse(dt);
    } else if (!this.paused && !this.busy) {
      this.t += dt;
      if (this.t >= this.timeline.durations[this.idx]) {
        this.go(this.idx + 1);
      }
    }

    this.spin -= dt * 0.9;

    const br = this.mode === 'browse';
    const tx = br ? this.browseTX : this.curTX;
    const nextPoses: CasePose[] = [];

    this.cases.forEach((c, i) => {
      const a = this.snap[i];
      const b = br
        ? this.browseLayout(i, a)
        : this.timeline.layouts[this.idx](i, this.t, a);
      const hard = Boolean(b.hard);
      const delay = br ? i * 0.02 : this.timeline.delays[this.idx](i);
      const dur = br ? 1.1 : TRANSITION_DURATION;
      const k = hard || tx.instant ? 1 : ioc(cl((this.t - delay) / dur));
      const flo = hard ? 0 : Math.sin(k * PI);
      const sg = i % 2 ? 1 : -1;
      const o = makePose();
      POSE_KEYS.forEach((key) => {
        o[key] = a[key] + (b[key] - a[key]) * k;
      });
      if (!hard) applyTransitionPath(o, a, b, k, flo, sg, i, tx.m);
      nextPoses.push(o);

      c.root.visible = o.s > 0.01;
      c.root.position.set(o.x, o.y, o.z);
      c.root.rotation.set(o.rx, o.ry, o.rz);
      c.root.scale.setScalar(Math.max(o.s, 0.0001));
      c.pivot.rotation.y = o.lid;
      c.pivot.position.z = CASE_DP / 2 - 0.015 + 1.3 * o.ex;
      c.disc.position.set(0.06 + o.dx, 0, -0.045 + o.dz + 0.5 * o.ex);
      c.disc.rotation.z = this.spin * (1 + i * 0.07) + o.dsp;
      c.backG.position.z = -1.0 * o.ex;
      c.trayG.position.z = -0.45 * o.ex;
      c.spineG.position.x = -0.5 * o.ex;
    });
    this.last = nextPoses;

    const cb = br ? this.browseCamera() : this.timeline.cameras[this.idx](this.t);
    const kc = tx.instant
      ? 1
      : ioc(cl(this.t / ((br ? 1.1 : TRANSITION_DURATION) + 0.7)));
    const cc = cb.map((v, j) => this.snapCam[j] + (v - this.snapCam[j]) * kc) as CameraPose;
    this.lastCam = cc;

    const fc = Math.sin(kc * PI);
    const pf = tx.cam === 'punch' ? 1 - 0.4 * fc : 1;
    const px = cc[3] + (cc[0] - cc[3]) * this.zf * pf;
    const py = cc[4] + (cc[1] - cc[4]) * this.zf * pf;
    const pz = cc[5] + (cc[2] - cc[5]) * this.zf * pf;
    const pk = !br && this.idx > 0 ? 1 : 0;
    this.mx += (this.pmx * pk - this.mx) * Math.min(1, dt * 2);
    this.my += (this.pmy * pk - this.my) * Math.min(1, dt * 2);

    camera.position.set(
      px + Math.sin(now * 0.8) * 0.06 + this.mx * 0.9,
      py + Math.sin(now * 1.3) * 0.045 - this.my * 0.5,
      pz,
    );
    camera.lookAt(cc[3], cc[4], cc[5]);

    if (tx.cam === 'whip') {
      camera.rotateZ(fc * 0.3 * (this.idx % 2 ? 1 : -1));
    }

    const targetFov =
      cc[6] + (tx.cam === 'whip' ? 28 : tx.cam === 'punch' ? 10 : 0) * fc;
    if (Math.abs(camera.fov - targetFov) > 0.01) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    watermark.updateTransform(camera);

    if (this.idx > 0) {
      const pct = Math.min(100, (this.t / this.timeline.durations[this.idx]) * 100);
      this.callbacks.onProgressUpdate(this.idx, pct);
    }

    if (this.podG) {
      const isPodium = !br && this.idx === this.timeline.totalScenes - 1;
      this.podK += ((isPodium ? 1 : 0) - this.podK) * Math.min(1, dt * 3);
      this.podG.visible = this.podK > 0.01;
      this.podG.position.y = -9 * (1 - this.podK);
    }

    renderer.render(scene, camera);
    this.recorder?.captureFrame();
  };
}

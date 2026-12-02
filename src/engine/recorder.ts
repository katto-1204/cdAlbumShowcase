import type * as THREE from 'three';
import type { AudioEngine } from './audio';
import { pad } from './math';

const REC_SEL = '#in-t .w span, .in-k span, #in-s, #num, #title, #artist';

export interface RecorderCallbacks {
  onStatusChange: (recording: boolean, label: string) => void;
  onStartAutoIntro: () => void;
}

export class ShowcaseRecorder {
  private recorder: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  private startTime = 0;
  private autoStop = false;
  private lastSec = -1;
  private recCanvas: HTMLCanvasElement | null = null;
  private rctx: CanvasRenderingContext2D | null = null;
  private stopTimer: number | null = null;

  private readonly glCanvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly audio: AudioEngine;
  private readonly callbacks: RecorderCallbacks;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    audio: AudioEngine,
    callbacks: RecorderCallbacks,
  ) {
    this.renderer = renderer;
    this.glCanvas = renderer.domElement;
    this.scene = scene;
    this.camera = camera;
    this.audio = audio;
    this.callbacks = callbacks;
  }

  isRecording(): boolean {
    return this.recorder !== null;
  }

  toggle(): void {
    if (this.recorder) {
      this.autoStop = false;
      this.recorder.stop();
      return;
    }

    this.audio.init();
    this.recCanvas = document.createElement('canvas');
    this.recCanvas.width = this.glCanvas.width;
    this.recCanvas.height = this.glCanvas.height;
    this.rctx = this.recCanvas.getContext('2d');

    const stream = this.recCanvas.captureStream(60);
    const audioStream = this.audio.getRecordStream();
    if (audioStream) {
      audioStream.getAudioTracks().forEach((track) => stream.addTrack(track));
    }

    const mimeType = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ].find((m) => MediaRecorder.isTypeSupported(m));

    this.recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 14e6,
    });
    this.chunks = [];
    this.recorder.ondataavailable = (e) => {
      if (e.data.size) this.chunks.push(e.data);
    };
    this.recorder.onstop = () => {
      const a = document.createElement('a');
      const url = URL.createObjectURL(new Blob(this.chunks, { type: 'video/webm' }));
      a.href = url;
      a.download = 'album-showcase.webm';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      this.recorder = null;
      this.recCanvas = null;
      this.rctx = null;
      if (this.stopTimer !== null) {
        window.clearTimeout(this.stopTimer);
        this.stopTimer = null;
      }
      this.callbacks.onStatusChange(false, '● Rec');
    };

    this.recorder.start(250);
    this.startTime = performance.now();
    this.lastSec = -1;
    this.autoStop = true;
    this.callbacks.onStatusChange(true, '■ 00:00');
    this.callbacks.onStartAutoIntro();

    this.stopTimer = window.setTimeout(() => {
      if (this.recorder && this.autoStop) {
        this.autoStop = false;
        this.recorder.stop();
      }
    }, 60000);
  }

  captureFrame(): void {
    if (!this.recorder || !this.rctx || !this.recCanvas) return;
    const sec = ((performance.now() - this.startTime) / 1000) | 0;
    if (sec !== this.lastSec) {
      this.lastSec = sec;
      this.callbacks.onStatusChange(true, `■ ${pad((sec / 60) | 0)}:${pad(sec % 60)}`);
    }
    if (this.autoStop && performance.now() - this.startTime >= 60000) {
      this.autoStop = false;
      this.recorder.stop();
      return;
    }

    this.rctx.drawImage(this.glCanvas, 0, 0);
    document.querySelectorAll(REC_SEL).forEach((el) => this.drawEl(el));
  }

  takeScreenshot(): void {
    this.renderer.render(this.scene, this.camera);
    this.glCanvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      const url = URL.createObjectURL(blob);
      a.href = url;
      a.download = 'album-showcase.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    });
  }

  dispose(): void {
    if (this.stopTimer !== null) {
      window.clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    if (this.recorder && this.recorder.state !== 'inactive') {
      this.autoStop = false;
      this.recorder.stop();
    }
  }

  private drawEl(el: Element): void {
    if (!this.rctx || !this.recCanvas) return;
    let alpha = 1;
    for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
      const c = getComputedStyle(n);
      if (c.display === 'none' || c.visibility === 'hidden') return;
      alpha *= Number(c.opacity);
      if (alpha < 0.01) return;
    }

    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const cr = this.glCanvas.getBoundingClientRect();
    const k = this.recCanvas.width / cr.width;
    let txt = el.textContent || '';
    if (!txt) return;
    if (cs.textTransform === 'uppercase') txt = txt.toUpperCase();

    this.rctx.save();
    this.rctx.globalAlpha = alpha;
    this.rctx.fillStyle = cs.color;
    this.rctx.font = `${cs.fontWeight} ${parseFloat(cs.fontSize) * k}px ${cs.fontFamily}`;
    this.rctx.textBaseline = 'middle';
    if ('letterSpacing' in this.rctx) {
      (this.rctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
        `${(parseFloat(cs.letterSpacing) || 0) * k}px`;
    }
    const ctr = cs.textAlign === 'center' && cs.display !== 'inline-block';
    this.rctx.textAlign = ctr ? 'center' : 'left';
    this.rctx.fillText(
      txt,
      ((ctr ? r.left + r.width / 2 : r.left) - cr.left) * k,
      (r.top + r.height / 2 - cr.top) * k,
    );
    this.rctx.restore();
  }
}

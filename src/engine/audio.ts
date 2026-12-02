type WhooshPreset = [name: string, play: () => void];

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private recordDest: MediaStreamAudioDestinationNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private whooshIndex = 1; // Defaults to 'Shuffle'
  private readonly presets: WhooshPreset[];

  constructor() {
    this.presets = [
      ['Original', () => this.sfxWhooshOriginal()],
      [
        'Shuffle',
        () => {
          const pool = this.presets.slice(2).filter((w) => w[0] !== 'Harp gliss');
          pool[(Math.random() * pool.length) | 0][1]();
        },
      ],
      [
        'Glass sweep',
        () => {
          const ctx = this.ctx!;
          const master = this.master!;
          const n = ctx.currentTime;
          const s = this.nz(n, 1);
          const f = this.bq('bandpass', 600, 1.5);
          const g = this.gn(0);
          f.frequency.setValueAtTime(600, n);
          f.frequency.exponentialRampToValueAtTime(7000, n + 0.55);
          f.frequency.exponentialRampToValueAtTime(2500, n + 0.95);
          g.gain.setValueAtTime(0, n);
          g.gain.linearRampToValueAtTime(0.2, n + 0.3);
          g.gain.linearRampToValueAtTime(0, n + 0.95);
          this.chain(s, f, g, master);

          const s2 = this.nz(n, 1);
          const hp = this.bq('highpass', 5500);
          const g2 = this.gn(0);
          g2.gain.setValueAtTime(0, n + 0.1);
          g2.gain.linearRampToValueAtTime(0.07, n + 0.45);
          g2.gain.linearRampToValueAtTime(0, n + 0.95);
          this.chain(s2, hp, g2, master);
        },
      ],
      [
        'Rewind',
        () => {
          const ctx = this.ctx!;
          const master = this.master!;
          const n = ctx.currentTime;
          const o = this.osc('sawtooth', 1400);
          const lp = this.bq('lowpass', 3000, 2);
          const g = this.gn(0);
          const s = this.nz(n, 0.7);
          const hp = this.bq('highpass', 3000);
          const ng = this.gn(0.12);
          o.frequency.setValueAtTime(1400, n);
          o.frequency.exponentialRampToValueAtTime(70, n + 0.7);
          lp.frequency.setValueAtTime(3000, n);
          lp.frequency.exponentialRampToValueAtTime(200, n + 0.7);
          g.gain.setValueAtTime(0, n);
          g.gain.linearRampToValueAtTime(0.12, n + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, n + 0.75);
          ng.gain.setValueAtTime(0.12, n);
          ng.gain.exponentialRampToValueAtTime(0.001, n + 0.6);
          this.chain(o, lp, g, master);
          this.chain(s, hp, ng, master);
          o.start(n);
          o.stop(n + 0.8);
        },
      ],
      [
        'Laser zip',
        () => {
          const ctx = this.ctx!;
          const master = this.master!;
          const n = ctx.currentTime;
          const o = this.osc('triangle', 180);
          const g = this.gn(0);
          const lfo = this.osc('sine', 38);
          const lg = this.gn(40);
          o.frequency.setValueAtTime(180, n);
          o.frequency.exponentialRampToValueAtTime(5200, n + 0.28);
          o.frequency.exponentialRampToValueAtTime(900, n + 0.5);
          lfo.connect(lg);
          lg.connect(o.frequency);
          g.gain.setValueAtTime(0, n);
          g.gain.linearRampToValueAtTime(0.16, n + 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, n + 0.55);
          this.chain(o, g, master);
          o.start(n);
          lfo.start(n);
          o.stop(n + 0.6);
          lfo.stop(n + 0.6);
        },
      ],
      [
        'Sub drop',
        () => {
          const ctx = this.ctx!;
          const master = this.master!;
          const n = ctx.currentTime;
          const o = this.osc('sine', 140);
          const g = this.gn(0);
          const s = this.nz(n, 0.9);
          const lp = this.bq('lowpass', 3000);
          const ng = this.gn(0);
          o.frequency.setValueAtTime(140, n);
          o.frequency.exponentialRampToValueAtTime(32, n + 0.9);
          g.gain.setValueAtTime(0, n);
          g.gain.linearRampToValueAtTime(0.35, n + 0.04);
          g.gain.exponentialRampToValueAtTime(0.001, n + 1);
          lp.frequency.setValueAtTime(3000, n);
          lp.frequency.exponentialRampToValueAtTime(120, n + 0.8);
          ng.gain.setValueAtTime(0, n);
          ng.gain.linearRampToValueAtTime(0.25, n + 0.05);
          ng.gain.exponentialRampToValueAtTime(0.001, n + 0.8);
          this.chain(o, g, master);
          this.chain(s, lp, ng, master);
          o.start(n);
          o.stop(n + 1.05);
        },
      ],
      [
        'Reverse cymbal',
        () => {
          const ctx = this.ctx!;
          const master = this.master!;
          const n = ctx.currentTime;
          const s = this.nz(n, 0.9);
          const hp = this.bq('highpass', 2500);
          const g = this.gn(0.001);
          const o = this.osc('sine', 110);
          const og = this.gn(0);
          g.gain.setValueAtTime(0.001, n);
          g.gain.exponentialRampToValueAtTime(0.28, n + 0.8);
          g.gain.linearRampToValueAtTime(0, n + 0.86);
          hp.frequency.setValueAtTime(2500, n);
          hp.frequency.exponentialRampToValueAtTime(8000, n + 0.8);
          og.gain.setValueAtTime(0, n + 0.8);
          og.gain.linearRampToValueAtTime(0.35, n + 0.81);
          og.gain.exponentialRampToValueAtTime(0.001, n + 1.05);
          o.frequency.setValueAtTime(110, n + 0.8);
          o.frequency.exponentialRampToValueAtTime(45, n + 1);
          this.chain(s, hp, g, master);
          this.chain(o, og, master);
          o.start(n + 0.8);
          o.stop(n + 1.1);
        },
      ],
      [
        'Card flick',
        () => {
          const ctx = this.ctx!;
          const master = this.master!;
          const n = ctx.currentTime;
          [0, 0.11].forEach((d, i) => {
            const t = n + d;
            const s = this.nz(t, 0.2);
            const f = this.bq('bandpass', 1800, 1.8);
            const g = this.gn(0);
            f.frequency.setValueAtTime(1800, t);
            f.frequency.exponentialRampToValueAtTime(7000, t + 0.1);
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(i ? 0.14 : 0.24, t + 0.012);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
            this.chain(s, f, g, master);
          });
        },
      ],
      [
        'Wind-up',
        () => {
          const ctx = this.ctx!;
          const master = this.master!;
          const n = ctx.currentTime;
          const o = this.osc('sawtooth', 160);
          const o2 = this.osc('sawtooth', 161.6);
          const lp = this.bq('lowpass', 300, 4);
          const g = this.gn(0);
          const s = this.nz(n + 0.75, 0.1);
          const hp = this.bq('highpass', 1800);
          const pg = this.gn(0.3);
          [o, o2].forEach((x) => {
            x.frequency.setValueAtTime(x.frequency.value, n);
            x.frequency.exponentialRampToValueAtTime(x.frequency.value * 10, n + 0.75);
          });
          lp.frequency.setValueAtTime(300, n);
          lp.frequency.exponentialRampToValueAtTime(5000, n + 0.75);
          g.gain.setValueAtTime(0, n);
          g.gain.linearRampToValueAtTime(0.1, n + 0.7);
          g.gain.linearRampToValueAtTime(0, n + 0.8);
          pg.gain.setValueAtTime(0.3, n + 0.75);
          pg.gain.exponentialRampToValueAtTime(0.001, n + 0.85);
          this.chain(o, lp);
          this.chain(o2, lp);
          this.chain(lp, g, master);
          this.chain(s, hp, pg, master);
          o.start(n);
          o2.start(n);
          o.stop(n + 0.85);
          o2.stop(n + 0.85);
        },
      ],
      [
        'Harp gliss',
        () => {
          const ctx = this.ctx!;
          const master = this.master!;
          const n = ctx.currentTime;
          [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1568, 1760].forEach(
            (hz, i) => {
              const t = n + i * 0.045;
              const o = this.osc('triangle', hz);
              const g = this.gn(0);
              g.gain.setValueAtTime(0, t);
              g.gain.linearRampToValueAtTime(0.09, t + 0.008);
              g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
              this.chain(o, g, master);
              o.start(t);
              o.stop(t + 0.5);
            },
          );
        },
      ],
      [
        'Doppler pass',
        () => {
          const ctx = this.ctx!;
          const master = this.master!;
          const n = ctx.currentTime;
          const s = this.nz(n, 1);
          const f = this.bq('bandpass', 2600, 2);
          const g = this.gn(0.01);
          const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
          f.frequency.setValueAtTime(2600, n);
          f.frequency.setValueAtTime(2600, n + 0.38);
          f.frequency.exponentialRampToValueAtTime(350, n + 0.95);
          g.gain.setValueAtTime(0.01, n);
          g.gain.exponentialRampToValueAtTime(0.3, n + 0.42);
          g.gain.exponentialRampToValueAtTime(0.005, n + 1);
          if (p) {
            p.pan.setValueAtTime(-1, n);
            p.pan.linearRampToValueAtTime(1, n + 1);
            this.chain(s, f, g, p, master);
          } else {
            this.chain(s, f, g, master);
          }
        },
      ],
      [
        'Bass sweep',
        () => {
          const ctx = this.ctx!;
          const master = this.master!;
          const n = ctx.currentTime;
          const o = this.osc('sawtooth', 55);
          const o2 = this.osc('square', 55.4);
          const q = this.gn(0.5);
          const lp = this.bq('lowpass', 120, 6);
          const g = this.gn(0);
          lp.frequency.setValueAtTime(120, n);
          lp.frequency.exponentialRampToValueAtTime(3200, n + 0.5);
          lp.frequency.exponentialRampToValueAtTime(150, n + 0.95);
          g.gain.setValueAtTime(0, n);
          g.gain.linearRampToValueAtTime(0.2, n + 0.35);
          g.gain.linearRampToValueAtTime(0, n + 0.95);
          this.chain(o, lp);
          this.chain(o2, q, lp);
          this.chain(lp, g, master);
          o.start(n);
          o2.start(n);
          o.stop(n + 1);
          o2.stop(n + 1);
        },
      ],
    ];
  }

  init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext!;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    this.master.connect(this.ctx.destination);
    this.recordDest = this.ctx.createMediaStreamDestination();
    this.master.connect(this.recordDest);
    this.noiseBuffer = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  getRecordStream(): MediaStream | null {
    return this.recordDest ? this.recordDest.stream : null;
  }

  isMuted(): boolean {
    return this.muted;
  }

  getWhooshName(): string {
    return this.presets[this.whooshIndex][0];
  }

  toggleMute(): boolean {
    this.init();
    this.muted = !this.muted;
    if (this.master) {
      this.master.gain.value = this.muted ? 0 : 1;
    }
    return this.muted;
  }

  cycleWhoosh(): string {
    this.init();
    this.whooshIndex = (this.whooshIndex + 1) % this.presets.length;
    this.playWhoosh();
    return this.getWhooshName();
  }

  playWhoosh(): void {
    if (!this.ctx || !this.master) return;
    this.presets[this.whooshIndex][1]();
    this.airPuff();
  }

  playClick(): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const n = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    const h = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    const o = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    s.buffer = this.noiseBuffer;
    h.type = 'highpass';
    h.frequency.value = 2500;
    g.gain.setValueAtTime(0.35, n);
    g.gain.exponentialRampToValueAtTime(0.001, n + 0.05);
    s.connect(h);
    h.connect(g);
    g.connect(this.master);
    s.start(n);
    s.stop(n + 0.06);

    o.frequency.setValueAtTime(200, n);
    o.frequency.exponentialRampToValueAtTime(70, n + 0.12);
    og.gain.setValueAtTime(0.3, n);
    og.gain.exponentialRampToValueAtTime(0.001, n + 0.14);
    o.connect(og);
    og.connect(this.master);
    o.start(n);
    o.stop(n + 0.15);
  }

  dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.master = null;
      this.recordDest = null;
      this.noiseBuffer = null;
    }
  }

  private sfxWhooshOriginal(): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const n = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    s.buffer = this.noiseBuffer;
    f.type = 'bandpass';
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(300, n);
    f.frequency.exponentialRampToValueAtTime(3500, n + 0.5);
    f.frequency.exponentialRampToValueAtTime(400, n + 1.1);
    g.gain.setValueAtTime(0, n);
    g.gain.linearRampToValueAtTime(0.22, n + 0.35);
    g.gain.linearRampToValueAtTime(0, n + 1.1);
    s.connect(f);
    f.connect(g);
    g.connect(this.master);
    s.start(n);
    s.stop(n + 1.2);
  }

  private airPuff(): void {
    const n = this.ctx!.currentTime;
    const s = this.nz(n, 0.8);
    const f = this.bq('bandpass', 1800, 0.6);
    const g = this.gn(0);
    f.frequency.setValueAtTime(1800, n);
    f.frequency.exponentialRampToValueAtTime(5200, n + 0.5);
    g.gain.setValueAtTime(0, n);
    g.gain.linearRampToValueAtTime(0.045, n + 0.22);
    g.gain.linearRampToValueAtTime(0, n + 0.75);
    this.chain(s, f, g, this.master!);
  }

  private nz(t: number, d: number): AudioBufferSourceNode {
    const s = this.ctx!.createBufferSource();
    s.buffer = this.noiseBuffer;
    s.loop = true;
    s.start(t);
    s.stop(t + d);
    return s;
  }

  private bq(type: BiquadFilterType, freq: number, Q?: number): BiquadFilterNode {
    const b = this.ctx!.createBiquadFilter();
    b.type = type;
    b.frequency.value = freq;
    if (Q !== undefined) b.Q.value = Q;
    return b;
  }

  private gn(value: number): GainNode {
    const g = this.ctx!.createGain();
    g.gain.value = value;
    return g;
  }

  private osc(type: OscillatorType, freq: number): OscillatorNode {
    const o = this.ctx!.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    return o;
  }

  private chain(...nodes: AudioNode[]): AudioNode {
    return nodes.reduce((prev, curr) => {
      prev.connect(curr);
      return curr;
    });
  }
}

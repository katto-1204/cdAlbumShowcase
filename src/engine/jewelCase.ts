import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type {
  AlbumCover,
  CaseMaterialSet,
  ImageSource,
  JewelCaseObject,
} from '../types/showcase';

export const CASE_W = 2.84;
export const CASE_H = 2.5;
export const CASE_DP = 0.2;
export const CASE_LW = CASE_W - 0.18;

export const createCanvas = (w: number, h = w): HTMLCanvasElement => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

export const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

export const readImageFile = (file: File): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export const toSquareCanvas = (img: ImageSource): HTMLCanvasElement => {
  const c = createCanvas(768);
  const x = c.getContext('2d')!;
  const w = img instanceof HTMLImageElement ? img.naturalWidth || img.width : img.width;
  const h = img instanceof HTMLImageElement ? img.naturalHeight || img.height : img.height;
  if (w === h) {
    x.drawImage(img, 0, 0, 768, 768);
    return c;
  }
  const sample = createCanvas(1).getContext('2d')!;
  sample.drawImage(img, 0, 0, 1, 1);
  const p = sample.getImageData(0, 0, 1, 1).data;
  x.fillStyle = `rgb(${p[0]},${p[1]},${p[2]})`;
  x.fillRect(0, 0, 768, 768);
  const k = 768 / Math.max(w, h);
  x.drawImage(img, (768 - w * k) / 2, (768 - h * k) / 2, w * k, h * k);
  return c;
};

export const avgColor = (img: ImageSource): [number, number, number] => {
  const c = createCanvas(8);
  const x = c.getContext('2d')!;
  x.drawImage(img, 0, 0, 8, 8);
  const d = x.getImageData(0, 0, 8, 8).data;
  let r = 0;
  let g = 0;
  let b = 0;
  for (let i = 0; i < d.length; i += 4) {
    r += d[i];
    g += d[i + 1];
    b += d[i + 2];
  }
  const n = d.length / 4;
  return [r / n, g / n, b / n];
};

const coverCanvas = (img: ImageSource): HTMLCanvasElement => {
  const c = createCanvas(768);
  const x = c.getContext('2d')!;
  x.drawImage(img, 0, 0, 768, 768);
  return c;
};

const discCanvas = (img: ImageSource): HTMLCanvasElement => {
  const c = createCanvas(512);
  const x = c.getContext('2d')!;
  x.fillStyle = '#dfe2e7';
  x.beginPath();
  x.arc(256, 256, 256, 0, 7);
  x.fill();
  x.save();
  x.beginPath();
  x.arc(256, 256, 250, 0, 7);
  x.arc(256, 256, 104, 0, 7);
  x.clip('evenodd');
  x.drawImage(img, 0, 0, 512, 512);
  x.restore();
  x.strokeStyle = 'rgba(90,95,105,.6)';
  x.lineWidth = 2;
  [104, 96, 60].forEach((r) => {
    x.beginPath();
    x.arc(256, 256, r, 0, 7);
    x.stroke();
  });
  return c;
};

const backCanvas = (img: ImageSource, title: string, artist: string): HTMLCanvasElement => {
  const c = createCanvas(520, 460);
  const x = c.getContext('2d')!;
  const k = (img.width || 512) / 512;
  x.drawImage(img, 0, 26 * k, 512 * k, 454 * k, 0, 0, 520, 460);
  x.fillStyle = 'rgba(0,0,0,.58)';
  x.fillRect(290, 0, 230, 460);
  x.fillStyle = '#fff';
  x.font = '700 28px Satoshi, sans-serif';
  x.fillText(title.toUpperCase().slice(0, 16), 310, 60);
  x.fillStyle = '#bbb';
  x.font = '500 18px Satoshi, sans-serif';
  x.fillText(artist, 310, 90);
  for (let i = 0; i < 11; i++) {
    x.fillStyle = 'rgba(255,255,255,.55)';
    x.fillRect(310, 130 + i * 24, 70 + ((i * 47) % 110), 6);
  }
  x.fillStyle = '#eee';
  x.fillRect(420, 395, 80, 40);
  for (let i = 0; i < 22; i++) {
    x.fillStyle = '#000';
    x.fillRect(425 + i * 3.4, 399, 1 + (i % 3), 32);
  }
  return c;
};

const spineCanvas = (
  img: ImageSource,
  title: string,
  artist: string,
): HTMLCanvasElement => {
  const c = createCanvas(1024, 96);
  const x = c.getContext('2d')!;
  const [r, g, b] = avgColor(img);

  // Rich album-tinted spine backdrop with subtle vertical sheen
  const bg = x.createLinearGradient(0, 0, 1024, 0);
  bg.addColorStop(0, `rgb(${Math.round(r * 0.42)},${Math.round(g * 0.42)},${Math.round(b * 0.42)})`);
  bg.addColorStop(0.5, `rgb(${Math.round(r * 0.28)},${Math.round(g * 0.28)},${Math.round(b * 0.28)})`);
  bg.addColorStop(1, `rgb(${Math.round(r * 0.18)},${Math.round(g * 0.18)},${Math.round(b * 0.18)})`);
  x.fillStyle = bg;
  x.fillRect(0, 0, 1024, 96);

  // Mini cover art strip at the top of the spine (left in horizontal canvas)
  x.drawImage(img, 0, 0, img.width || 512, img.height || 512, 14, 10, 116, 76);
  x.strokeStyle = 'rgba(255,255,255,0.35)';
  x.lineWidth = 2;
  x.strokeRect(14, 10, 116, 76);

  // Accent divider bar
  x.fillStyle = 'rgba(255,255,255,0.78)';
  x.fillRect(148, 14, 6, 68);

  // Bold title + artist along the spine
  x.fillStyle = '#fff';
  x.font = '800 38px Satoshi, sans-serif';
  x.textBaseline = 'middle';
  const label = [title, artist]
    .filter(Boolean)
    .map((s) => s.toUpperCase())
    .join('  ·  ');
  x.fillText(label, 174, 50, 730);

  // Archival catalog badge at the bottom of the spine
  x.fillStyle = 'rgba(255,255,255,0.88)';
  x.fillRect(928, 16, 76, 64);
  x.fillStyle = '#111';
  x.font = '900 24px Satoshi, sans-serif';
  x.textAlign = 'center';
  x.fillText('CD', 966, 50);

  return c;
};

export interface SharedCaseResources {
  clear: THREE.MeshPhysicalMaterial;
  smoke: THREE.MeshPhysicalMaterial;
  silver: THREE.MeshPhysicalMaterial;
  edgeMat: THREE.LineBasicMaterial;
  rainbowTex: THREE.CanvasTexture;
  gBack: RoundedBoxGeometry;
  gLid: RoundedBoxGeometry;
  gSpine: RoundedBoxGeometry;
  eBack: THREE.EdgesGeometry;
  eLid: THREE.EdgesGeometry;
  eSpine: THREE.EdgesGeometry;
  gTray: THREE.BoxGeometry;
  gRim: THREE.BoxGeometry;
  gRimH: THREE.BoxGeometry;
  gHub: THREE.CylinderGeometry;
  gCard: THREE.PlaneGeometry;
  gBook: THREE.PlaneGeometry;
  gLbl: THREE.PlaneGeometry;
  gDiscTop: THREE.RingGeometry;
  gDiscBody: THREE.LatheGeometry;
  spineBasis: THREE.Matrix4;
  dispose: () => void;
}

export function createSharedCaseResources(): SharedCaseResources {
  const clear = new THREE.MeshPhysicalMaterial({
    color: 0x0b1118,
    transparent: true,
    opacity: 0.07,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    roughness: 0.12,
    metalness: 0,
    specularIntensity: 0.6,
    envMapIntensity: 0.45,
    depthWrite: false,
  });

  const smoke = new THREE.MeshPhysicalMaterial({
    color: 0x04070b,
    transparent: true,
    opacity: 0.42,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    roughness: 0.25,
    metalness: 0,
    specularIntensity: 0.4,
    envMapIntensity: 0.3,
    depthWrite: false,
  });

  const rb = createCanvas(512, 8);
  const rx = rb.getContext('2d')!;
  const rg = rx.createLinearGradient(0, 0, 512, 0);
  for (let k = 0; k <= 24; k++) {
    rg.addColorStop(k / 24, `hsl(${(k * 60) % 360},70%,76%)`);
  }
  rx.fillStyle = rg;
  rx.fillRect(0, 0, 512, 8);
  const rainbowTex = new THREE.CanvasTexture(rb);
  rainbowTex.colorSpace = THREE.SRGBColorSpace;
  rainbowTex.wrapS = THREE.RepeatWrapping;

  const silver = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: rainbowTex,
    metalness: 0.9,
    roughness: 0.22,
    iridescence: 1,
    iridescenceIOR: 1.6,
    iridescenceThicknessRange: [250, 800],
    envMapIntensity: 1.1,
    side: THREE.DoubleSide,
  });

  const edgeMat = new THREE.LineBasicMaterial({
    color: 0xd8ecff,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });

  const gBack = new RoundedBoxGeometry(CASE_W, CASE_H, 0.03, 2, 0.012);
  const gLid = new RoundedBoxGeometry(CASE_LW, CASE_H, 0.03, 2, 0.012);
  const gSpine = new RoundedBoxGeometry(0.18, CASE_H, CASE_DP, 2, 0.012);
  const eBack = new THREE.EdgesGeometry(gBack, 25);
  const eLid = new THREE.EdgesGeometry(gLid, 25);
  const eSpine = new THREE.EdgesGeometry(gSpine, 25);
  const gTray = new THREE.BoxGeometry(2.62, CASE_H - 0.1, 0.025);
  const gRim = new THREE.BoxGeometry(0.05, CASE_H - 0.1, 0.07);
  const gRimH = new THREE.BoxGeometry(2.62, 0.05, 0.07);
  const gHub = new THREE.CylinderGeometry(0.16, 0.18, 0.045, 32);
  const gCard = new THREE.PlaneGeometry(2.6, 2.3);
  const gBook = new THREE.PlaneGeometry(2.4, 2.4);
  const gLbl = new THREE.PlaneGeometry(CASE_H - 0.2, CASE_DP - 0.04);
  const gDiscTop = new THREE.RingGeometry(0.15, 1.2, 96);
  const gDiscBody = new THREE.LatheGeometry(
    [
      [0.15, 0],
      [1.2, 0],
      [1.2, 0.024],
      [0.15, 0.024],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    96,
  );
  const spineBasis = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(-1, 0, 0),
  );

  return {
    clear,
    smoke,
    silver,
    edgeMat,
    rainbowTex,
    gBack,
    gLid,
    gSpine,
    eBack,
    eLid,
    eSpine,
    gTray,
    gRim,
    gRimH,
    gHub,
    gCard,
    gBook,
    gLbl,
    gDiscTop,
    gDiscBody,
    spineBasis,
    dispose: () => {
      [clear, smoke, silver, edgeMat].forEach((m) => m.dispose());
      rainbowTex.dispose();
      [
        gBack,
        gLid,
        gSpine,
        eBack,
        eLid,
        eSpine,
        gTray,
        gRim,
        gRimH,
        gHub,
        gCard,
        gBook,
        gLbl,
        gDiscTop,
        gDiscBody,
      ].forEach((g) => g.dispose());
    },
  };
}

export function createCaseMaterials(
  cover: AlbumCover,
  img: ImageSource,
  anisotropy: number,
): CaseMaterialSet {
  const makeTex = (canvas: HTMLCanvasElement): THREE.CanvasTexture => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = anisotropy;
    return t;
  };

  const gloss = (
    canvas: HTMLCanvasElement,
    emissiveIntensity: number,
    rough: number,
    metal = 0,
  ): THREE.MeshPhysicalMaterial => {
    const map = makeTex(canvas);
    return new THREE.MeshPhysicalMaterial({
      map,
      emissiveMap: map,
      emissive: 0xffffff,
      emissiveIntensity,
      roughness: Math.max(rough, 0.6),
      metalness: metal * 0.3,
      clearcoat: 0.15,
      clearcoatRoughness: 0.5,
      envMapIntensity: 0.25,
      specularIntensity: 0.4,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
  };

  return {
    booklet: gloss(coverCanvas(img), 0.55, 0.25),
    discTop: gloss(discCanvas(img), 0.5, 0.12, 0.25),
    back: gloss(backCanvas(img, cover.title, cover.artist), 0.5, 0.25),
    spine: gloss(spineCanvas(img, cover.title, cover.artist), 0.9, 0.2),
  };
}

export function disposeCaseMaterials(set: CaseMaterialSet): void {
  Object.values(set).forEach((m) => {
    m.map?.dispose();
    m.emissiveMap?.dispose();
    m.dispose();
  });
}

export function createJewelCase(
  materials: CaseMaterialSet,
  res: SharedCaseResources,
  scene: THREE.Scene,
): JewelCaseObject {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';

  const backG = new THREE.Group();
  const trayG = new THREE.Group();
  const spineG = new THREE.Group();
  root.add(backG, trayG, spineG);

  const add = (
    g: THREE.BufferGeometry,
    m: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D = root,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  const line = (
    g: THREE.EdgesGeometry,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D = root,
  ): THREE.LineSegments => {
    const l = new THREE.LineSegments(g, res.edgeMat);
    l.position.set(x, y, z);
    parent.add(l);
    return l;
  };

  add(res.gBack, res.clear, 0, 0, -0.1, backG);
  line(res.eBack, 0, 0, -0.1, backG);

  const card = add(res.gCard, materials.back, 0, 0, -0.0865, backG);
  card.rotation.y = Math.PI;

  add(res.gTray, res.smoke, 0.08, 0, -0.0725, trayG);
  add(res.gRim, res.smoke, -1.2, 0, -0.04, trayG);
  add(res.gRim, res.smoke, 1.37, 0, -0.04, trayG);
  add(res.gRimH, res.smoke, 0.08, CASE_H / 2 - 0.05, -0.04, trayG);
  add(res.gRimH, res.smoke, 0.08, -CASE_H / 2 + 0.05, -0.04, trayG);
  add(res.gHub, res.smoke, 0.06, 0, -0.0375, trayG).rotation.x = Math.PI / 2;

  add(res.gSpine, res.clear, -CASE_W / 2 + 0.09, 0, 0, spineG);
  line(res.eSpine, -CASE_W / 2 + 0.09, 0, 0, spineG);

  const lbl = add(res.gLbl, materials.spine, -CASE_W / 2 + 0.005, 0, 0, spineG);
  lbl.setRotationFromMatrix(res.spineBasis);

  const disc = new THREE.Group();
  disc.position.set(0.06, 0, -0.045);
  root.add(disc);
  add(res.gDiscBody, res.silver, 0, 0, 0, disc).rotation.x = Math.PI / 2;
  const top = add(res.gDiscTop, materials.discTop, 0, 0, 0.0245, disc);

  const pivot = new THREE.Group();
  pivot.position.set(-CASE_W / 2 + 0.18, 0, CASE_DP / 2 - 0.015);
  root.add(pivot);
  add(res.gLid, res.clear, CASE_LW / 2, 0, 0, pivot);
  line(res.eLid, CASE_LW / 2, 0, 0, pivot);
  const booklet = add(res.gBook, materials.booklet, 1.38, 0, -0.022, pivot);

  scene.add(root);
  return { root, pivot, disc, backG, trayG, spineG, card, lbl, top, booklet };
}

export function createPodium(
  scene: THREE.Scene,
  edgeMat: THREE.LineBasicMaterial,
  podX: readonly number[],
  podH: readonly number[],
  podY: number,
): THREE.Group {
  const podG = new THREE.Group();
  podG.visible = false;
  scene.add(podG);

  const podMat = new THREE.MeshStandardMaterial({
    color: 0x23272f,
    roughness: 0.55,
    metalness: 0.1,
    envMapIntensity: 0.5,
  });

  podX.forEach((px, r) => {
    const h = podH[r];
    const g = new THREE.BoxGeometry(3.3, h, 2.6);
    const m = new THREE.Mesh(g, podMat);
    m.position.set(px, podY + h / 2, 0.3);
    podG.add(m);

    const l = new THREE.LineSegments(new THREE.EdgesGeometry(g), edgeMat);
    l.position.copy(m.position);
    podG.add(l);

    const c = createCanvas(256);
    const x = c.getContext('2d')!;
    x.fillStyle = 'rgba(255,255,255,.9)';
    x.font = '900 200px Satoshi, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(String(r + 1), 128, 138);
    const tt = new THREE.CanvasTexture(c);
    tt.colorSpace = THREE.SRGBColorSpace;
    const numMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 1.3),
      new THREE.MeshBasicMaterial({
        map: tt,
        transparent: true,
        opacity: 0.85,
        toneMapped: false,
        depthWrite: false,
      }),
    );
    numMesh.position.set(px, podY + h / 2, 0.3 + 1.31);
    podG.add(numMesh);
  });

  const gc = createCanvas(256);
  const gx = gc.getContext('2d')!;
  const gg = gx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gg.addColorStop(0, 'rgba(255,255,255,.35)');
  gg.addColorStop(1, 'rgba(255,255,255,0)');
  gx.fillStyle = gg;
  gx.fillRect(0, 0, 256, 256);
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 11),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(gc),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      opacity: 0.5,
    }),
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0, podY + 0.01, 0);
  podG.add(glow);

  return podG;
}

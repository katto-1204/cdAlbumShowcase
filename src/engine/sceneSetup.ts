import * as THREE from 'three';
import { createCanvas } from './jewelCase';

export interface SceneBundle {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  anisotropy: number;
  watermark: {
    mesh: THREE.Mesh;
    drawText: (text: string) => void;
    setVisible: (visible: boolean) => void;
    updateTransform: (camera: THREE.PerspectiveCamera) => void;
  };
  dispose: () => void;
}

const deg = THREE.MathUtils.degToRad;

export function createSceneBundle(container: HTMLElement): SceneBundle {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.domElement.style.touchAction = 'none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const camera = new THREE.PerspectiveCamera(
    40,
    window.innerWidth / window.innerHeight,
    0.1,
    200,
  );
  scene.add(camera);

  const anisotropy = renderer.capabilities.getMaxAnisotropy();

  // Colourful studio environment: big coloured softboxes -> rainbow reflections on the clear plastic
  const env = new THREE.Scene();
  env.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(40, 40, 40),
      new THREE.MeshBasicMaterial({ color: 0x1a1c26, side: THREE.BackSide }),
    ),
  );

  const softboxes: Array<[number, number, number, number, number, number, number]> = [
    [8, 14, 0xff3aa8, 6, -10, 0, 3],
    [8, 14, 0x35d0ff, 6, 10, 1, 4],
    [16, 5, 0xffffff, 9, 0, 12, 2],
    [12, 6, 0xffe14d, 5, 0, -11, 5],
    [7, 16, 0x8a5bff, 6, 8, 0, -12],
    [16, 4, 0xffffff, 7, -5, 5, 13],
    [7, 14, 0x3dffb0, 4, -9, -2, -9],
    [1.2, 24, 0xffffff, 16, -4, 0, 13],
    [1.2, 24, 0xffffff, 14, 5, 0, 13],
    [24, 1.2, 0xffffff, 12, 0, 6, 13],
  ];

  softboxes.forEach(([w, h, color, intensity, x, y, z]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color)
          .lerp(new THREE.Color(0xffffff), 0.8)
          .multiplyScalar(intensity * 0.3),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    env.add(m);
  });

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(env, 0.03);
  scene.environment = envRT.texture;
  pmrem.dispose();

  const keyLight = new THREE.DirectionalLight(0xffffff, 0.7);
  keyLight.position.set(3, 5, 7);
  scene.add(keyLight);

  // 3D watermark drawn in the camera view so it lands in screenshots and WebM recordings
  const wmCanvas = createCanvas(768, 120);
  const wmCtx = wmCanvas.getContext('2d')!;
  const wmTex = new THREE.CanvasTexture(wmCanvas);
  wmTex.colorSpace = THREE.SRGBColorSpace;
  const wmGeo = new THREE.PlaneGeometry(1, 120 / 768);
  const wmMat = new THREE.MeshBasicMaterial({
    map: wmTex,
    transparent: true,
    opacity: 0.5,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const wmMesh = new THREE.Mesh(wmGeo, wmMat);
  wmMesh.renderOrder = 999;
  camera.add(wmMesh);

  const drawText = (txt: string): void => {
    wmCtx.clearRect(0, 0, 768, 120);
    wmCtx.font = '700 84px "Brier Sans", Satoshi, sans-serif';
    wmCtx.textBaseline = 'middle';
    wmCtx.fillStyle = '#fff';
    if ('letterSpacing' in wmCtx) {
      (wmCtx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '14px';
    }
    const w = wmCtx.measureText(txt).width;
    const sz = Math.max(24, Math.min(84, Math.floor((84 * 750) / Math.max(w, 1))));
    if (sz < 84) {
      wmCtx.font = `700 ${sz}px "Brier Sans", Satoshi, sans-serif`;
    }
    wmCtx.fillText(txt, 8, 64);
    wmTex.needsUpdate = true;
  };

  const setVisible = (visible: boolean): void => {
    wmMesh.visible = visible;
  };

  const updateTransform = (cam: THREE.PerspectiveCamera): void => {
    const hh = 2 * 10 * Math.tan(deg(cam.fov / 2));
    const sc = hh * 0.2;
    wmMesh.scale.setScalar(sc);
    wmMesh.position.set(
      (-cam.aspect * hh) / 2 + hh * 0.05 + sc / 2,
      hh / 2 - hh * 0.1,
      -10,
    );
  };

  return {
    renderer,
    scene,
    camera,
    anisotropy,
    watermark: {
      mesh: wmMesh,
      drawText,
      setVisible,
      updateTransform,
    },
    dispose: () => {
      envRT.dispose();
      wmGeo.dispose();
      wmMat.dispose();
      wmTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}

import { ThreeApp, THREE } from '../../ThreeApp.js';
import { createEventHorizonScene, loadThzModelIntoScene } from './scene/EventHorizonScene.js';
import { HorizonCamera } from './camera/HorizonCamera.js';

export class EventHorizonApp {
  constructor({ container, onStatus, onError }) {
    this.engine = new ThreeApp({
      container,
      background: 0x03050a,
      camera: { fov: 42, near: 0.1, far: 100, position: [0, 0, 9.4] },
    });
    this.engine.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.engine.renderer.toneMappingExposure = 1.12;
    this.engine.renderer.setClearColor(0x03050a, 1);
    this.onStatus = onStatus;
    this.onError = onError;
    this.frame = null;
    this.objects = createEventHorizonScene(this.engine.scene, this.requestRender);
    this.camera = new HorizonCamera(this.engine.camera, this.engine.renderer, this.objects);
    this.camera.fit();
    this.resizeObserver = new ResizeObserver(() => { this.engine.resize(); this.camera.fit(); this.requestRender(); });
    this.resizeObserver.observe(container);
  }

  async start() {
    this.onStatus?.('LOADING ASSETS');
    try {
      this.objects.model = await loadThzModelIntoScene(this.engine.scene);
      this.camera.fit();
      this.onStatus?.('STATIC STUDY READY');
      this.requestRender();
    } catch (error) {
      this.onError?.(error);
      this.onStatus?.('ASSET ISSUE');
      this.requestRender();
    }
  }

  requestRender = () => {
    if (this.frame !== null) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = null;
      this.engine.renderer.render(this.engine.scene, this.engine.camera);
    });
  };

  dispose() {
    this.resizeObserver.disconnect();
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.engine.disposeObject(this.engine.scene);
    this.engine.dispose();
  }
}

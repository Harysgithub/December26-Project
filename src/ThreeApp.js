import * as THREE from 'three';

/** A small, lifecycle-aware wrapper around a Three.js scene. */
export class ThreeApp {
  constructor({ container, background = 0x10131b, camera = {} } = {}) {
    if (!container) throw new Error('ThreeApp requires a container element.');

    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(background);
    this.camera = new THREE.PerspectiveCamera(
      camera.fov ?? 45,
      1,
      camera.near ?? 0.1,
      camera.far ?? 100,
    );
    this.camera.position.set(...(camera.position ?? [0, 1.5, 5]));
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.domElement.className = 'three-canvas';
    this.container.appendChild(this.renderer.domElement);

    this.objects = new Map();
    this.updaters = new Set();
    this.clock = new THREE.Clock();
    this.running = false;
    this.frameId = null;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);
    this.resize();
  }

  add(name, object) {
    if (this.objects.has(name)) throw new Error(`An object named "${name}" already exists.`);
    this.objects.set(name, object);
    this.scene.add(object);
    return object;
  }

  get(name) {
    return this.objects.get(name);
  }

  remove(name, { dispose = true } = {}) {
    const object = this.objects.get(name);
    if (!object) return false;
    this.scene.remove(object);
    this.objects.delete(name);
    if (dispose) this.disposeObject(object);
    return true;
  }

  onUpdate(callback) {
    this.updaters.add(callback);
    return () => this.updaters.delete(callback);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.clock.start();
    this.tick();
  }

  stop() {
    this.running = false;
    if (this.frameId !== null) cancelAnimationFrame(this.frameId);
    this.frameId = null;
  }

  resize() {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    if (this.camera.isOrthographicCamera) {
      const viewHeight = this.camera.userData.viewHeight ?? (this.camera.top - this.camera.bottom);
      const halfHeight = viewHeight / 2;
      const halfWidth = halfHeight * (width / height);
      this.camera.left = -halfWidth;
      this.camera.right = halfWidth;
      this.camera.top = halfHeight;
      this.camera.bottom = -halfHeight;
    } else {
      this.camera.aspect = width / height;
    }
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  setCamera(camera) {
    this.camera = camera;
    this.resize();
  }

  disposeObject(object) {
    object.traverse?.((child) => {
      child.geometry?.dispose();
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.filter(Boolean).forEach((material) => {
        for (const value of Object.values(material)) {
          if (value?.isTexture) value.dispose();
        }
        material.dispose();
      });
    });
  }

  dispose() {
    this.stop();
    this.resizeObserver.disconnect();
    for (const object of this.objects.values()) this.disposeObject(object);
    this.objects.clear();
    this.updaters.clear();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  tick = () => {
    if (!this.running) return;
    const delta = this.clock.getDelta();
    const elapsed = this.clock.elapsedTime;
    for (const update of this.updaters) update(delta, elapsed, this);
    this.renderer.render(this.scene, this.camera);
    this.frameId = requestAnimationFrame(this.tick);
  };
}

export { THREE };

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ThreeApp } from './ThreeApp.js';
import cityReferenceUrl from '../City Render 2017.png';

export class CityScene {
  constructor(container, callbacks) {
    this.callbacks = callbacks;
    this.app = new ThreeApp({
      container,
      background: 0x0b1421,
      camera: { fov: 39, near: 0.01, far: 2000, position: [0, 4, 12] },
    });
    this.app.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.app.renderer.toneMappingExposure = 1.08;
    this.app.renderer.setClearColor(0x0b1421, 1);
    this.controls = new OrbitControls(this.app.camera, this.app.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 0.5;
    this.controls.maxDistance = 1200;
    this.controls.target.set(0, 0, 0);

    this.hemisphere = new THREE.HemisphereLight(0xe2efff, 0x344154, 1.05);
    this.key = new THREE.DirectionalLight(0xfff0d9, 2.1);
    this.key.position.set(5, 8, 6);
    this.fill = new THREE.DirectionalLight(0x9bbdd2, 0.55);
    this.fill.position.set(-7, 3, -4);
    this.rim = new THREE.DirectionalLight(0xb4d8e5, 0.85);
    this.rim.position.set(1, 5, -8);
    this.app.scene.add(this.hemisphere, this.key, this.fill, this.rim);

    this.theme = 'dark';
    this.timeOfDay = 'night';
    this.intensity = 1;
    this.model = null;
    this.fallback = null;
    this.wireframe = false;
    this.initialCamera = null;
    this.applyEnvironment();
    this.app.onUpdate(() => this.controls.update());
    this.app.start();
    this.load();
  }

  load() {
    new GLTFLoader().load('/city-2017.glb', (gltf) => {
      this.model = gltf.scene;
      const bounds = new THREE.Box3().setFromObject(this.model);
      if (bounds.isEmpty()) {
        this.callbacks.onSourceError(new Error('The city model has no visible geometry.'));
        this.loadReference();
        return;
      }
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      const maxDimension = Math.max(size.x, size.y, size.z, 0.001);
      this.model.position.sub(center);

      const neutral = new THREE.MeshStandardMaterial({
        color: this.timeOfDay === 'day'
          ? (this.theme === 'light' ? 0x77838d : 0x707e87)
          : (this.theme === 'light' ? 0x8293aa : 0xaab9cb),
        roughness: 0.78,
        metalness: 0.04,
      });
      this.model.traverse((child) => {
        if (!child.isMesh) return;
        const previous = Array.isArray(child.material) ? child.material : [child.material];
        previous.filter(Boolean).forEach((material) => material.dispose());
        child.material = neutral;
        child.castShadow = false;
        child.receiveShadow = false;
      });
      this.app.add('city', this.model);
      this.frameObject(this.model, maxDimension);
      this.callbacks.onLoaded({ geometry: 'GLB · loaded', scale: `${maxDimension.toFixed(2)} u` });
    }, undefined, (error) => {
      this.callbacks.onSourceError(error);
      this.loadReference();
    });
  }

  loadReference() {
    const loader = new THREE.TextureLoader();
    loader.load(cityReferenceUrl, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      const aspect = texture.image.width / texture.image.height;
      const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(10 * aspect, 10), material);
      this.fallback = plane;
      this.app.add('reference-render', plane);
      this.frameObject(plane, Math.max(10 * aspect, 10));
      this.callbacks.onFallback();
    }, undefined, (error) => this.callbacks.onReferenceError(error));
  }

  frameObject(object, dimension) {
    const distance = dimension * 1.65;
    this.controls.target.set(0, 0, 0);
    this.app.camera.position.set(distance * 0.38, distance * 0.28, distance);
    this.app.camera.near = Math.max(0.01, distance / 1000);
    this.app.camera.far = Math.max(2000, distance * 20);
    this.app.camera.updateProjectionMatrix();
    this.controls.minDistance = dimension * 0.25;
    this.controls.maxDistance = dimension * 8;
    this.controls.update();
    this.initialCamera = {
      position: this.app.camera.position.clone(),
      target: this.controls.target.clone(),
    };
  }

  reset() {
    if (!this.initialCamera) return;
    this.app.camera.position.copy(this.initialCamera.position);
    this.controls.target.copy(this.initialCamera.target);
    this.controls.update();
  }

  setWireframe(enabled) {
    this.wireframe = enabled;
    if (this.model) {
      this.model.traverse((child) => {
        if (child.isMesh && child.material) child.material.wireframe = enabled;
      });
    } else if (this.fallback?.material) {
      this.fallback.material.wireframe = enabled;
      this.fallback.material.needsUpdate = true;
    }
  }

  setIntensity(value) {
    this.intensity = value;
    const presets = {
      day: this.theme === 'light'
        ? { hemisphere: 1.2, key: 2.3, fill: 0.7, rim: 0.6 }
        : { hemisphere: 1.05, key: 2.1, fill: 0.55, rim: 0.85 },
      night: this.theme === 'light'
        ? { hemisphere: 0.52, key: 0.86, fill: 0.32, rim: 0.58 }
        : { hemisphere: 0.42, key: 0.7, fill: 0.24, rim: 0.48 },
    };
    const preset = presets[this.timeOfDay];
    this.hemisphere.intensity = preset.hemisphere * value;
    this.key.intensity = preset.key * value;
    this.fill.intensity = preset.fill * value;
    this.rim.intensity = preset.rim * value;
  }

  setTheme(theme) {
    this.theme = theme === 'light' ? 'light' : 'dark';
    this.applyEnvironment();
  }

  setTimeOfDay(timeOfDay) {
    this.timeOfDay = timeOfDay === 'day' ? 'day' : 'night';
    this.applyEnvironment();
  }

  applyEnvironment() {
    const isDay = this.timeOfDay === 'day';
    const isLightUi = this.theme === 'light';
    const background = isDay
      ? (isLightUi ? 0xe4ecef : 0x8299a3)
      : (isLightUi ? 0x17263a : 0x0b1421);
    this.app.scene.background.set(background);
    this.app.renderer.setClearColor(background, 1);

    if (isDay) {
      this.hemisphere.color.set(isLightUi ? 0xffffff : 0xe2efff);
      this.hemisphere.groundColor.set(isLightUi ? 0x9caab2 : 0x344154);
      this.key.color.set(0xfff0d9);
      this.fill.color.set(isLightUi ? 0xc2d5df : 0x9bbdd2);
      this.rim.color.set(isLightUi ? 0xd7e4e9 : 0xb4d8e5);
    } else {
      this.hemisphere.color.set(0x9fb4d2);
      this.hemisphere.groundColor.set(0x202d43);
      this.key.color.set(0xc4d6f2);
      this.fill.color.set(0x718fb6);
      this.rim.color.set(0x8ca7d1);
    }

    if (this.model) {
      this.model.traverse((child) => {
        if (child.isMesh && child.material?.color) {
          const materialColor = isDay
            ? (isLightUi ? 0x77838d : 0x707e87)
            : (isLightUi ? 0x8293aa : 0xaab9cb);
          child.material.color.set(materialColor);
        }
      });
    }
    this.setIntensity(this.intensity);
  }

  dispose() {
    this.controls.dispose();
    this.app.dispose();
  }
}

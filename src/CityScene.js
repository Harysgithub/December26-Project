import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ThreeApp } from './ThreeApp.js';
import cityReferenceUrl from '../City Render 2017.png';
import bikeModelUrl from '../assets/3d/exhibits/002-bike/exports/002-bike-exhibit-v002.glb?url';
import bikeExplodeLayout from '../assets/3d/exhibits/002-bike/metadata/exploded-view-layout.json';

export const EXHIBITS = [
  {
    id: '001',
    key: 'city',
    title: 'The 2017 City',
    category: 'ARCHITECTURAL STUDY · 2017',
    description: 'An imagined urban landscape, composed of improbable structures and looping paths.',
    classification: 'Speculative city',
    year: '2017',
    geometry: 'GLB · loaded',
    modelUrl: '/city-2017.glb',
    fallback: true,
    neutralMaterial: true,
  },
  {
    id: '002',
    key: 'bike',
    title: 'Aprilia RSV4 1000',
    category: 'MECHANICAL STUDY · RSV4',
    description: 'A named-part motorcycle assembly, ready to inspect as one machine or component by component.',
    classification: 'Motorcycle assembly',
    year: '2018',
    geometry: 'STEP assembly · 21 parts',
    modelUrl: bikeModelUrl,
    explodeLayout: bikeExplodeLayout,
    fallback: false,
    neutralMaterial: false,
  },
];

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
    this.currentExhibit = null;
    this.currentObjectKey = null;
    this.loadSequence = 0;
    this.explodeParts = [];
    this.explodeProgress = 0;
    this.wireframe = false;
    this.initialCamera = null;
    this.applyEnvironment();
    this.app.onUpdate(() => this.controls.update());
    this.app.start();
  }

  setExhibit(exhibit) {
    const requestId = ++this.loadSequence;
    this.clearExhibit();
    this.currentExhibit = exhibit;
    this.callbacks.onLoading(exhibit);
    new GLTFLoader().load(exhibit.modelUrl, (gltf) => {
      if (requestId !== this.loadSequence) {
        this.disposeTree(gltf.scene);
        return;
      }
      this.model = gltf.scene;
      const bounds = new THREE.Box3().setFromObject(this.model);
      if (bounds.isEmpty()) {
        this.handleModelError(exhibit, new Error('The model has no visible geometry.'));
        return;
      }
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      const maxDimension = Math.max(size.x, size.y, size.z, 0.001);
      this.model.position.sub(center);

      if (exhibit.neutralMaterial) this.applyNeutralMaterial(this.model);
      this.currentObjectKey = `exhibit-${exhibit.key}`;
      this.app.add(this.currentObjectKey, this.model);
      this.frameObject(this.model, maxDimension);
      this.collectExplodeParts(exhibit.explodeLayout);
      this.setWireframe(this.wireframe);
      this.applyEnvironment();
      const scale = exhibit.key === 'bike' ? `${maxDimension.toFixed(3)} m` : `${maxDimension.toFixed(2)} u`;
      this.callbacks.onLoaded({ exhibit, geometry: exhibit.geometry, scale, canExplode: this.explodeParts.length > 0 });
    }, undefined, (error) => {
      if (requestId !== this.loadSequence) return;
      this.handleModelError(exhibit, error);
    });
  }

  handleModelError(exhibit, error) {
    this.callbacks.onSourceError(exhibit, error);
    if (exhibit.fallback) this.loadReference();
  }

  clearExhibit() {
    if (this.currentObjectKey) this.app.remove(this.currentObjectKey);
    this.currentObjectKey = null;
    this.model = null;
    this.fallback = null;
    this.explodeParts = [];
    this.explodeProgress = 0;
    this.initialCamera = null;
  }

  disposeTree(root) {
    root.traverse((child) => {
      child.geometry?.dispose();
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.filter(Boolean).forEach((material) => {
        for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
        material.dispose();
      });
    });
  }

  applyNeutralMaterial(root) {
    const color = this.timeOfDay === 'day'
      ? (this.theme === 'light' ? 0x77838d : 0x707e87)
      : (this.theme === 'light' ? 0x8293aa : 0xaab9cb);
    const neutral = new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.04 });
    root.traverse((child) => {
      if (!child.isMesh) return;
      const previous = Array.isArray(child.material) ? child.material : [child.material];
      previous.filter(Boolean).forEach((material) => {
        for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
        material.dispose();
      });
      child.material = neutral;
      child.castShadow = false;
      child.receiveShadow = false;
    });
  }

  collectExplodeParts(layout) {
    if (!layout?.components?.length || !this.model) return;
    const nodes = new Map();
    this.model.traverse((object) => {
      if (object.name) nodes.set(object.name, object);
    });
    this.explodeParts = layout.components.flatMap((component) => {
      const object = nodes.get(component.name);
      if (!object) return [];
      return [{
        object,
        basePosition: object.position.clone(),
        offset: new THREE.Vector3(component.offsetMeters.x, component.offsetMeters.y, component.offsetMeters.z),
      }];
    });
    this.setExplode(0);
  }

  setExplode(progress) {
    this.explodeProgress = THREE.MathUtils.clamp(progress, 0, 1);
    for (const part of this.explodeParts) {
      part.object.position.copy(part.basePosition).addScaledVector(part.offset, this.explodeProgress);
    }
  }

  loadReference() {
    const loader = new THREE.TextureLoader();
    loader.load(cityReferenceUrl, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      const aspect = texture.image.width / texture.image.height;
      const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(10 * aspect, 10), material);
      this.fallback = plane;
      this.currentObjectKey = 'reference-render';
      this.app.add(this.currentObjectKey, plane);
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
    const root = this.model || this.fallback;
    if (!root) return;
    root.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.filter(Boolean).forEach((material) => {
        material.wireframe = enabled;
        material.needsUpdate = true;
      });
    });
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

    if (this.model && this.currentExhibit?.neutralMaterial) {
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

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ThreeApp } from './ThreeApp.js';
import cityReferenceUrl from '../City Render 2017.png';
import bikeModelUrl from '../assets/3d/exhibits/002-bike/exports/002-bike-exhibit-v002.glb?url';
import bikeExplodeLayout from '../assets/3d/exhibits/002-bike/metadata/exploded-view-layout.json';
import { getVisualStyle } from './morphism/VisualStyleRegistry.js';
import { VisualStyleApplier } from './morphism/VisualStyleApplier.js';

const FRAME_OCCUPANCY = 0.9;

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
    this.backgroundTarget = null;
    this.controls = new OrbitControls(this.app.camera, this.app.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 0.5;
    this.controls.maxDistance = 1200;
    this.controls.target.set(0, 0, 0);
    this.autoRotate = false;
    this.autoRotateSpeed = (Math.PI * 2) / 90;
    this.autoRotateSpeedScale = 1;
    this.handleManualControlStart = () => this.setAutoRotate(false);
    this.controls.addEventListener('start', this.handleManualControlStart);

    this.hemisphere = new THREE.HemisphereLight(0xe2efff, 0x344154, 1.05);
    this.key = new THREE.DirectionalLight(0xfff0d9, 2.1);
    this.key.position.set(5, 8, 6);
    this.fill = new THREE.DirectionalLight(0x9bbdd2, 0.55);
    this.fill.position.set(-7, 3, -4);
    this.rim = new THREE.DirectionalLight(0xb4d8e5, 0.85);
    this.rim.position.set(1, 5, -8);
    this.app.scene.add(this.hemisphere, this.key, this.fill, this.rim);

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
    this.activeVisualStyle = 'wireframe';
    this.visualStyleApplier = new VisualStyleApplier();
    this.initialCamera = null;
    this.frameBounds = null;
    this.projectionMode = 'perspective';
    this.perspectiveFov = this.app.camera.fov;
    this.defaultViewDirection = new THREE.Vector3(0.35, 0.28, 1).normalize();
    this.resizeObserver = new ResizeObserver(() => this.handleViewportResize());
    this.resizeObserver.observe(container);
    this.applyEnvironment();
    this.app.onUpdate((delta) => {
      this.controls.update();
      if (this.autoRotate && this.model) this.model.rotation.y += this.autoRotateSpeed * this.autoRotateSpeedScale * delta;
      const background = this.app.scene.background;
      if (this.backgroundTarget) {
        const difference = (background.r - this.backgroundTarget.r) ** 2
          + (background.g - this.backgroundTarget.g) ** 2
          + (background.b - this.backgroundTarget.b) ** 2;
        if (difference > 0.000001) background.lerp(this.backgroundTarget, 1 - Math.exp(-delta * 8));
        else background.copy(this.backgroundTarget);
        this.app.renderer.setClearColor(this.app.scene.background, 1);
      }
    });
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
        this.handleModelError(exhibit, new Error('The model has no visible geometry.'), requestId);
        return;
      }
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      const maxDimension = Math.max(size.x, size.y, size.z, 0.001);
      this.model.position.sub(center);
      this.frameBounds = new THREE.Box3().setFromObject(this.model);

      if (exhibit.neutralMaterial) this.applyNeutralMaterial(this.model);
      this.visualStyleApplier.capture(this.model);
      this.currentObjectKey = `exhibit-${exhibit.key}`;
      this.app.add(this.currentObjectKey, this.model);
      this.frameObject(this.model, maxDimension);
      this.collectExplodeParts(exhibit.explodeLayout);
      this.setWireframe(false);
      this.applyVisualStyle(this.activeVisualStyle);
      this.applyEnvironment();
      const scale = exhibit.key === 'bike' ? `${maxDimension.toFixed(3)} m` : `${maxDimension.toFixed(2)} u`;
      this.callbacks.onLoaded({ exhibit, geometry: exhibit.geometry, scale, canExplode: this.explodeParts.length > 0 });
    }, undefined, (error) => {
      if (requestId !== this.loadSequence) return;
      this.handleModelError(exhibit, error, requestId);
    });
  }

  handleModelError(exhibit, error, requestId) {
    if (this.model && !this.currentObjectKey) this.disposeTree(this.model);
    this.model = null;
    this.callbacks.onSourceError(exhibit, error);
    if (exhibit.fallback) this.loadReference(requestId);
  }

  clearExhibit() {
    this.visualStyleApplier.clear();
    if (this.currentObjectKey) this.app.remove(this.currentObjectKey);
    this.currentObjectKey = null;
    this.model = null;
    this.fallback = null;
    this.explodeParts = [];
    this.explodeProgress = 0;
    this.initialCamera = null;
    this.frameBounds = null;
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
    const color = this.timeOfDay === 'day' ? 0x707e87 : 0xaab9cb;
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

  loadReference(requestId) {
    const loader = new THREE.TextureLoader();
    loader.load(cityReferenceUrl, (texture) => {
      if (requestId !== this.loadSequence) {
        texture.dispose();
        return;
      }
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
    const bounds = this.frameBounds ?? new THREE.Box3().setFromObject(object);
    this.controls.target.set(0, 0, 0);
    const viewDirection = this.projectionMode === 'isometric' ? new THREE.Vector3(1, 1, 1).normalize() : this.defaultViewDirection;
    const distance = this.getFitDistance(bounds, this.controls.target, viewDirection, FRAME_OCCUPANCY);
    this.app.camera.position.copy(this.controls.target).addScaledVector(viewDirection, distance);
    if (this.app.camera.isOrthographicCamera) {
      const viewHeight = this.getOrthographicViewHeight(bounds, this.controls.target, viewDirection, FRAME_OCCUPANCY);
      this.app.camera.userData.viewHeight = viewHeight;
      const aspect = this.app.container.clientWidth / Math.max(1, this.app.container.clientHeight);
      this.app.camera.left = -viewHeight * aspect * 0.5;
      this.app.camera.right = viewHeight * aspect * 0.5;
      this.app.camera.top = viewHeight * 0.5;
      this.app.camera.bottom = -viewHeight * 0.5;
    }
    this.app.camera.near = Math.max(0.01, distance / 1000);
    this.app.camera.far = Math.max(2000, distance * 20, dimension * 12);
    this.app.camera.updateProjectionMatrix();
    this.controls.minDistance = Math.max(dimension * 0.12, 0.01);
    this.controls.maxDistance = Math.max(dimension * 30, distance * 6);
    this.controls.update();
    this.initialCamera = {
      position: this.app.camera.position.clone(),
      target: this.controls.target.clone(),
      zoom: this.app.camera.zoom,
    };
  }

  getFitDistance(bounds, target, direction, occupancy = 0.84) {
    const camera = this.app.camera;
    const fov = camera.isPerspectiveCamera ? camera.fov : this.perspectiveFov;
    const verticalTangent = Math.tan(THREE.MathUtils.degToRad(fov * 0.5));
    const aspect = camera.isPerspectiveCamera
      ? camera.aspect
      : this.app.container.clientWidth / Math.max(1, this.app.container.clientHeight);
    const horizontalTangent = verticalTangent * Math.max(aspect, 0.01);
    const forward = direction.clone().negate().normalize();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(forward, worldUp).normalize();
    if (right.lengthSq() < 1e-8) right.set(1, 0, 0);
    const up = new THREE.Vector3().crossVectors(right, forward).normalize();
    const corners = [
      [bounds.min.x, bounds.min.y, bounds.min.z], [bounds.min.x, bounds.min.y, bounds.max.z],
      [bounds.min.x, bounds.max.y, bounds.min.z], [bounds.min.x, bounds.max.y, bounds.max.z],
      [bounds.max.x, bounds.min.y, bounds.min.z], [bounds.max.x, bounds.min.y, bounds.max.z],
      [bounds.max.x, bounds.max.y, bounds.min.z], [bounds.max.x, bounds.max.y, bounds.max.z],
    ];
    let requiredDistance = 0.01;
    for (const [x, y, z] of corners) {
      const relative = new THREE.Vector3(x, y, z).sub(target);
      const depthOffset = relative.dot(direction);
      const horizontal = Math.abs(relative.dot(right)) / (horizontalTangent * occupancy);
      const vertical = Math.abs(relative.dot(up)) / (verticalTangent * occupancy);
      requiredDistance = Math.max(requiredDistance, depthOffset + horizontal, depthOffset + vertical);
    }
    return requiredDistance;
  }

  getOrthographicViewHeight(bounds, target, direction, occupancy = FRAME_OCCUPANCY) {
    const aspect = this.app.container.clientWidth / Math.max(1, this.app.container.clientHeight);
    const forward = direction.clone().negate().normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    if (right.lengthSq() < 1e-8) right.set(1, 0, 0);
    const up = new THREE.Vector3().crossVectors(right, forward).normalize();
    let halfWidth = 0;
    let halfHeight = 0;
    for (const x of [bounds.min.x, bounds.max.x]) {
      for (const y of [bounds.min.y, bounds.max.y]) {
        for (const z of [bounds.min.z, bounds.max.z]) {
          const relative = new THREE.Vector3(x, y, z).sub(target);
          halfWidth = Math.max(halfWidth, Math.abs(relative.dot(right)));
          halfHeight = Math.max(halfHeight, Math.abs(relative.dot(up)));
        }
      }
    }
    return 2 * Math.max(halfHeight / occupancy, halfWidth / (aspect * occupancy));
  }

  handleViewportResize() {
    if (!this.frameBounds || !this.initialCamera) return;
    const camera = this.app.camera;
    camera.updateProjectionMatrix();
    const wasAtDefault = camera.position.distanceTo(this.initialCamera.position) < 1e-3
      && this.controls.target.distanceTo(this.initialCamera.target) < 1e-3
      && Math.abs(camera.zoom - (this.initialCamera.zoom ?? 1)) < 1e-3;
    const defaultDirection = this.projectionMode === 'isometric' ? new THREE.Vector3(1, 1, 1).normalize() : this.defaultViewDirection;
    const defaultDistance = this.getFitDistance(this.frameBounds, new THREE.Vector3(0, 0, 0), defaultDirection, FRAME_OCCUPANCY);
    const nextDefaultPosition = defaultDirection.clone().multiplyScalar(defaultDistance);
    if (camera.isOrthographicCamera && wasAtDefault) {
      camera.userData.viewHeight = this.getOrthographicViewHeight(this.frameBounds, new THREE.Vector3(), defaultDirection, FRAME_OCCUPANCY);
    }
    if (camera.isOrthographicCamera) {
      const halfHeight = (camera.userData.viewHeight ?? (camera.top - camera.bottom)) * 0.5;
      const halfWidth = halfHeight * this.app.container.clientWidth / Math.max(1, this.app.container.clientHeight);
      camera.left = -halfWidth; camera.right = halfWidth;
      camera.top = halfHeight; camera.bottom = -halfHeight;
    }
    this.initialCamera.position.copy(nextDefaultPosition);
    this.initialCamera.target.set(0, 0, 0);
    this.initialCamera.zoom = camera.zoom;
    if (wasAtDefault) {
      camera.position.copy(nextDefaultPosition);
      this.controls.target.set(0, 0, 0);
    } else {
      const direction = camera.position.clone().sub(this.controls.target).normalize();
      const currentDistance = camera.position.distanceTo(this.controls.target);
      const neededDistance = this.getFitDistance(this.frameBounds, this.controls.target, direction, FRAME_OCCUPANCY);
      if (neededDistance > currentDistance) camera.position.copy(this.controls.target).addScaledVector(direction, neededDistance);
    }
    camera.updateProjectionMatrix();
    this.controls.update();
  }

  reset() {
    if (!this.initialCamera) return;
    this.app.camera.position.copy(this.initialCamera.position);
    this.controls.target.copy(this.initialCamera.target);
    this.app.camera.zoom = this.initialCamera.zoom ?? 1;
    this.app.camera.updateProjectionMatrix();
    this.controls.update();
  }

  setProjection(mode) {
    const nextMode = mode === 'isometric' ? 'isometric' : 'perspective';
    if (nextMode === this.projectionMode) return;
    const current = this.app.camera;
    const next = nextMode === 'isometric'
      ? new THREE.OrthographicCamera(-1, 1, 1, -1, current.near, current.far)
      : new THREE.PerspectiveCamera(this.perspectiveFov, this.app.container.clientWidth / Math.max(1, this.app.container.clientHeight), current.near, current.far);
    const target = this.controls.target.clone();
    let direction = current.position.clone().sub(target).normalize();
    let distance = current.position.distanceTo(target);
    if (nextMode === 'isometric') {
      direction = new THREE.Vector3(1, 1, 1).normalize();
    } else if (current.isOrthographicCamera) {
      const effectiveHeight = (current.userData.viewHeight ?? (current.top - current.bottom)) / current.zoom;
      distance = effectiveHeight / (2 * Math.tan(THREE.MathUtils.degToRad(this.perspectiveFov * 0.5)));
    }
    next.position.copy(current.position);
    next.position.copy(target).addScaledVector(direction, distance);
    next.quaternion.copy(current.quaternion);
    next.up.copy(current.up);
    if (next.isOrthographicCamera) {
      next.userData.viewHeight = this.frameBounds
        ? this.getOrthographicViewHeight(this.frameBounds, target, direction, FRAME_OCCUPANCY)
        : 2 * distance * Math.tan(THREE.MathUtils.degToRad(this.perspectiveFov * 0.5));
    }
    this.projectionMode = nextMode;
    this.app.setCamera(next);
    this.controls.object = next;
    this.controls.update();
    this.initialCamera = { position: next.position.clone(), target: target.clone(), zoom: next.zoom };
    this.onCameraChanged?.(next);
  }

  setAutoRotate(enabled) {
    this.autoRotate = Boolean(enabled);
  }

  setAutoRotateSpeed(scale) {
    this.autoRotateSpeedScale = Math.max(0.25, Math.min(3, Number(scale) || 1));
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

  applyVisualStyle(styleId) {
    const style = getVisualStyle(styleId);
    this.activeVisualStyle = style.id;
    this.wireframe = Boolean(style.material.wireframe);
    this.visualStyleApplier.apply(style.material);
    this.applyEnvironment();
    return style;
  }

  setIntensity(value) {
    this.intensity = value;
    const presets = {
      day: { hemisphere: 1.05, key: 2.1, fill: 0.55, rim: 0.85 },
      night: { hemisphere: 0.42, key: 0.7, fill: 0.24, rim: 0.48 },
    };
    const preset = presets[this.timeOfDay];
    const styleScale = getVisualStyle(this.activeVisualStyle).environment?.intensity ?? 1;
    this.hemisphere.intensity = preset.hemisphere * value * styleScale;
    this.key.intensity = preset.key * value * styleScale;
    this.fill.intensity = preset.fill * value * styleScale;
    this.rim.intensity = preset.rim * value * styleScale;
  }

  setTimeOfDay(timeOfDay) {
    this.timeOfDay = timeOfDay === 'day' ? 'day' : 'night';
    this.applyEnvironment();
  }

  applyEnvironment() {
    const isDay = this.timeOfDay === 'day';
    const style = getVisualStyle(this.activeVisualStyle).environment ?? {};
    const background = style[this.timeOfDay] ?? (isDay ? 0x8299a3 : 0x0b1421);
    if (!this.backgroundTarget) {
      this.app.scene.background.set(background);
      this.app.renderer.setClearColor(background, 1);
      this.backgroundTarget = new THREE.Color(background);
    } else this.backgroundTarget.set(background);

    if (isDay) {
      this.hemisphere.color.set(0xe2efff);
      this.hemisphere.groundColor.set(0x344154);
      this.key.color.set(style.key ?? 0xfff0d9);
      this.fill.color.set(style.fill ?? 0x9bbdd2);
      this.rim.color.set(style.rim ?? 0xb4d8e5);
    } else {
      this.hemisphere.color.set(0x9fb4d2);
      this.hemisphere.groundColor.set(0x202d43);
      this.key.color.set(style.key ?? 0xc4d6f2);
      this.fill.color.set(style.fill ?? 0x718fb6);
      this.rim.color.set(style.rim ?? 0x8ca7d1);
    }

    this.setIntensity(this.intensity);
  }

  dispose() {
    this.resizeObserver.disconnect();
    this.controls.removeEventListener('start', this.handleManualControlStart);
    this.controls.dispose();
    this.visualStyleApplier.clear();
    this.app.dispose();
  }
}

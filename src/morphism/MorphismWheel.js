import * as THREE from 'three';
import { VISUAL_STYLES } from './VisualStyleRegistry.js';

const CARD_WIDTH = 0.58;
const CARD_HEIGHT = 0.44;

function addMesh(group, geometry, material, position = [0, 0, 0], scale) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  if (scale) mesh.scale.set(...scale);
  group.add(mesh);
  return mesh;
}

function makePreview(type) {
  const group = new THREE.Group();
  const surface = (color, roughness = 0.42, metalness = 0.12, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const base = surface('#96aabd');
  const violet = surface('#a78bfa', 0.26, 0.5, { emissive: '#33205d', emissiveIntensity: 0.28 });
  const dark = surface('#26364c', 0.48, 0.28);
  const cyan = surface('#5ccce8', 0.3, 0.26, { emissive: '#123b49', emissiveIntensity: 0.3 });
  const pale = surface('#d4dce4', 0.7, 0.02);
  group.userData.previewMaterials = [base, violet, dark, cyan, pale];

  if (type === 'wireframe') addMesh(group, new THREE.IcosahedronGeometry(0.23, 1), new THREE.MeshStandardMaterial({ color: '#c6b5ff', wireframe: true, emissive: '#5937b1', emissiveIntensity: 0.35 }));
  if (type === 'clay') {
    addMesh(group, new THREE.SphereGeometry(0.2, 20, 14), surface('#c99e8c', 0.96), [-0.14, 0, 0]);
    addMesh(group, new THREE.SphereGeometry(0.12, 16, 12), surface('#d9bcae', 0.96), [0.14, -0.02, 0.025]);
  }
  if (type === 'neumorphism') {
    addMesh(group, new THREE.BoxGeometry(0.43, 0.15, 0.24), surface('#798b9c', 0.9), [0, -0.09, 0]);
    addMesh(group, new THREE.SphereGeometry(0.1, 16, 10), surface('#a9b8c6', 0.82), [0, 0.06, 0.05]);
  }
  if (type === 'glass') {
    addMesh(group, new THREE.SphereGeometry(0.21, 20, 14), new THREE.MeshPhysicalMaterial({ color: '#93e3f2', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.62, transmission: 0.2, thickness: 0.25 }));
    addMesh(group, new THREE.TorusGeometry(0.25, 0.015, 6, 40), cyan, [0, 0, -0.01]);
  }
  if (type === 'pbr') {
    addMesh(group, new THREE.TorusKnotGeometry(0.14, 0.055, 48, 8), new THREE.MeshStandardMaterial({ color: '#bcc7d1', metalness: 0.82, roughness: 0.23, envMapIntensity: 1.2 }));
  }
  if (type === 'skeuomorphism') {
    addMesh(group, new THREE.CylinderGeometry(0.17, 0.17, 0.1, 24), surface('#aa774c', 0.28, 0.75), [0, 0, 0], [1, 1, 0.8]);
    addMesh(group, new THREE.TorusGeometry(0.13, 0.018, 6, 28), pale, [0, 0, 0.07]);
    addMesh(group, new THREE.BoxGeometry(0.025, 0.12, 0.025), dark, [0, 0.03, 0.09]);
  }
  if (type === 'brutalism') {
    addMesh(group, new THREE.BoxGeometry(0.26, 0.26, 0.22), surface('#8b8d8e', 0.98), [-0.1, -0.02, 0]);
    addMesh(group, new THREE.BoxGeometry(0.16, 0.38, 0.2), surface('#6e7377', 0.98), [0.13, 0, -0.025]);
  }
  if (type === 'minimalism') {
    addMesh(group, new THREE.SphereGeometry(0.18, 24, 16), pale, [-0.1, 0, 0]);
    addMesh(group, new THREE.CylinderGeometry(0.1, 0.1, 0.26, 24), base, [0.16, 0, 0]);
  }
  if (type === 'holographic') {
    addMesh(group, new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshPhysicalMaterial({ color: '#a89aff', roughness: 0.18, metalness: 0.48, transparent: true, opacity: 0.8, emissive: '#5834ba', emissiveIntensity: 0.55, iridescence: 0.8, iridescenceIOR: 1.3 }));
    addMesh(group, new THREE.TorusGeometry(0.28, 0.012, 5, 42), cyan, [0, 0, -0.04]);
  }
  group.traverse((object) => {
    if (object.isMesh) object.userData.previewResource = true;
  });
  return group;
}

function drawTile(card, style, index, selected) {
  const { context, canvas, texture } = card;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = selected ? '#17233a' : '#0d1725';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = selected ? '#a88cff' : '#71839b';
  context.fillRect(0, 0, canvas.width, 5);
  context.strokeStyle = selected ? '#b59aff' : '#40536a';
  context.lineWidth = selected ? 4 : 2;
  context.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
  context.fillStyle = '#8799af';
  context.font = '600 22px ui-monospace, monospace';
  context.fillText(String(index + 1).padStart(2, '0'), 22, 43);
  context.fillStyle = selected ? '#e7e0ff' : '#d0d9e4';
  context.font = `600 ${style.name.length > 12 ? 31 : 36}px system-ui, sans-serif`;
  context.fillText(style.name, 22, 318, 455);
  context.fillStyle = selected ? '#b59aff' : '#72849a';
  context.font = '500 17px ui-monospace, monospace';
  context.fillText(selected ? 'SELECTED STUDY' : 'VISUAL LANGUAGE', 22, 345);
  texture.needsUpdate = true;
  card.shell.material.emissive.set(selected ? '#4c3a82' : '#101622');
  card.shell.material.emissiveIntensity = selected ? 0.2 : 0.025;
  card.shell.material.color.set(selected ? '#b9a2ff' : '#52657b');
}

/** Camera-relative 3D carousel; its actual tile meshes stay in the exhibit scene. */
export class MorphismWheel {
  constructor(camera, scene) {
    this.group = new THREE.Group();
    this.group.name = 'morphism-wheel';
    this.camera = camera;
    this.scene = scene;
    scene.add(this.group);
    this.cards = [];
    this.resources = new Set();
    this.position = 0;
    this.createPlatform();
    VISUAL_STYLES.forEach((style, index) => this.createCard(style, index));
    this.setPosition(0);
    this.syncCamera();
  }

  syncCamera() {
    this.group.position.copy(this.camera.position);
    this.group.quaternion.copy(this.camera.quaternion);
    const orthographicScale = this.camera.isOrthographicCamera
      ? THREE.MathUtils.clamp((this.camera.userData.viewHeight ?? 3.5) / 3.5, 1, 2.5)
      : 1;
    this.group.scale.setScalar(orthographicScale);
  }

  setCamera(camera) {
    this.camera = camera;
    this.syncCamera();
  }

  setVisible(visible) {
    this.group.visible = Boolean(visible);
  }

  createPlatform() {
    const diskMaterial = new THREE.MeshStandardMaterial({ color: '#111a29', metalness: 0.48, roughness: 0.54, transparent: true, opacity: 0.8 });
    const rimMaterial = new THREE.MeshStandardMaterial({ color: '#7055b6', metalness: 0.62, roughness: 0.28, emissive: '#35205e', emissiveIntensity: 0.55 });
    const disk = addMesh(this.group, new THREE.CylinderGeometry(1.88, 1.96, 0.075, 72), diskMaterial, [0, -1.1, -4.65]);
    disk.scale.set(1, 0.58, 1);
    const rim = addMesh(this.group, new THREE.TorusGeometry(1.86, 0.018, 7, 100), rimMaterial, [0, -1.055, -4.65]);
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(1, 0.58, 1);
    this.resources.add(disk.geometry); this.resources.add(diskMaterial);
    this.resources.add(rim.geometry); this.resources.add(rimMaterial);
  }

  createCard(style, index) {
    const cardGroup = new THREE.Group();
    cardGroup.userData.styleIndex = index;
    const shellGeometry = new THREE.BoxGeometry(CARD_WIDTH, CARD_HEIGHT, 0.09);
    const shellMaterial = new THREE.MeshStandardMaterial({ color: '#52657b', metalness: 0.56, roughness: 0.38, emissive: '#101622', emissiveIntensity: 0.02 });
    const shell = addMesh(cardGroup, shellGeometry, shellMaterial);
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 360;
    const context = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const faceMaterial = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
    const face = addMesh(cardGroup, new THREE.PlaneGeometry(CARD_WIDTH * 0.985, CARD_HEIGHT * 0.985), faceMaterial, [0, 0, 0.047]);
    face.userData.styleIndex = index;
    shell.userData.styleIndex = index;
    const preview = makePreview(style.preview);
    preview.position.set(0, 0.085, 0.09);
    preview.scale.setScalar(0.5);
    preview.traverse((object) => { if (object.isMesh) object.userData.styleIndex = index; });
    cardGroup.add(preview);
    this.group.add(cardGroup);
    const card = { group: cardGroup, shell, context, canvas, texture, style, index, preview };
    this.cards.push(card);
    this.resources.add(shellGeometry); this.resources.add(shellMaterial); this.resources.add(face.geometry); this.resources.add(faceMaterial); this.resources.add(texture);
    preview.userData.previewMaterials.forEach((material) => this.resources.add(material));
    preview.traverse((object) => {
      if (!object.isMesh) return;
      this.resources.add(object.geometry); this.resources.add(object.material);
    });
    drawTile(card, style, index, index === 0);
  }

  setPosition(position) {
    this.position = position;
    for (const card of this.cards) {
      let offset = card.index - position;
      while (offset > VISUAL_STYLES.length / 2) offset -= VISUAL_STYLES.length;
      while (offset < -VISUAL_STYLES.length / 2) offset += VISUAL_STYLES.length;
      const angle = offset * 0.17;
      const radius = 2.8;
      const emphasis = Math.exp(-Math.abs(offset) * 0.68);
      const x = radius * Math.sin(angle);
      const z = -3.42 - radius * (1 - Math.cos(angle)) * 1.45;
      card.group.position.set(x, -0.84 + emphasis * 0.09, z);
      card.group.rotation.y = -angle;
      const scale = 0.78 + emphasis * 0.28;
      card.group.scale.setScalar(scale);
      card.group.renderOrder = Math.round(20 - Math.abs(offset));
      const selected = Math.abs(offset) < 0.01;
      if (card.selected !== selected) {
        drawTile(card, card.style, card.index, selected);
        card.selected = selected;
      }
    }
  }

  getPickTargets() { return this.cards.map((card) => card.group); }

  dispose() {
    this.group.parent?.remove(this.group);
    for (const resource of this.resources) resource.dispose?.();
    this.resources.clear();
    this.cards = [];
  }
}

export const wrapStyleIndex = (index) => ((index % VISUAL_STYLES.length) + VISUAL_STYLES.length) % VISUAL_STYLES.length;
export const shortestStyleDelta = (from, to) => {
  let delta = wrapStyleIndex(to) - wrapStyleIndex(from);
  if (delta > VISUAL_STYLES.length / 2) delta -= VISUAL_STYLES.length;
  if (delta < -VISUAL_STYLES.length / 2) delta += VISUAL_STYLES.length;
  return delta;
};

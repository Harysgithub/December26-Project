import * as THREE from 'three';
import { VISUAL_STYLES } from './VisualStyleRegistry.js';
import { shortestStyleDelta, wrapStyleIndex } from './MorphismWheel.js';

/** Owns wheel-only input. The viewport above the wheel hit area remains available to OrbitControls. */
export class MorphismWheelController {
  constructor({ hitArea, canvas, camera, wheel, onSelect }) {
    this.hitArea = hitArea;
    this.canvas = canvas;
    this.camera = camera;
    this.wheel = wheel;
    this.onSelect = onSelect;
    this.position = 0;
    this.enabled = true;
    this.target = 0;
    this.selected = 0;
    this.animationFrame = null;
    this.drag = null;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.handleWheel = this.handleWheel.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    hitArea.addEventListener('wheel', this.handleWheel, { passive: false });
    hitArea.addEventListener('pointerdown', this.handlePointerDown);
    hitArea.addEventListener('pointermove', this.handlePointerMove);
    hitArea.addEventListener('pointerup', this.handlePointerUp);
    hitArea.addEventListener('pointercancel', this.handlePointerUp);
    hitArea.addEventListener('keydown', this.handleKeyDown);
    this.select(0, false);
  }

  notify(index) {
    this.selected = wrapStyleIndex(index);
    this.hitArea.setAttribute('aria-label', `Morphism style wheel. Selected ${VISUAL_STYLES[this.selected].name}. Use left and right arrow keys to choose a style.`);
    this.onSelect?.(VISUAL_STYLES[this.selected], this.selected);
  }

  handleWheel(event) {
    if (!this.enabled) return;
    event.preventDefault();
    const dominant = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (!dominant) return;
    const amount = Math.sign(dominant) * Math.min(3, Math.max(1, Math.round(Math.abs(dominant) / 95)));
    this.moveBy(amount);
  }

  handlePointerDown(event) {
    if (!this.enabled) return;
    if (event.button !== 0 && event.pointerType !== 'touch') return;
    this.hitArea.focus({ preventScroll: true });
    this.stopAnimation();
    this.target = this.position;
    this.drag = { id: event.pointerId, x: event.clientX, lastX: event.clientX, startX: event.clientX, moved: false, velocity: 0, time: performance.now() };
    this.hitArea.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  }

  handlePointerMove(event) {
    if (!this.enabled) return;
    if (!this.drag || this.drag.id !== event.pointerId) return;
    const dx = event.clientX - this.drag.lastX;
    if (Math.abs(event.clientX - this.drag.startX) > 7) this.drag.moved = true;
    const sensitivity = Math.max(52, this.hitArea.clientWidth / 10);
    this.position -= dx / sensitivity;
    const now = performance.now();
    const elapsed = Math.max(1, now - this.drag.time);
    this.drag.velocity = (-dx / sensitivity) / (elapsed / 1000);
    this.drag.lastX = event.clientX;
    this.drag.time = now;
    this.wheel.setPosition(this.position);
    event.preventDefault();
  }

  handlePointerUp(event) {
    if (!this.enabled) return;
    if (!this.drag || this.drag.id !== event.pointerId) return;
    const drag = this.drag;
    this.drag = null;
    if (!drag.moved) {
      const picked = this.pick(event.clientX, event.clientY);
      if (picked !== null) this.select(picked, true);
      return;
    }
    const momentum = Math.max(-1.35, Math.min(1.35, drag.velocity * 0.12));
    const target = Math.round(this.position + momentum);
    this.select(target, true, target);
  }

  pick(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const intersections = this.raycaster.intersectObjects(this.wheel.getPickTargets(), true);
    const hit = intersections[0]?.object?.userData?.styleIndex;
    if (hit !== undefined) return hit;

    // Ray hits can be missed on thin, angled card edges. Fall back to each tile's
    // projected screen bounds so clicking its visible face still selects it.
    this.camera.updateMatrixWorld(true);
    this.wheel.group.updateMatrixWorld(true);
    const focalPixels = rect.height / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)));
    let nearest = null;
    let nearestScore = Infinity;
    for (const card of this.wheel.cards) {
      const center = card.group.getWorldPosition(new THREE.Vector3());
      const local = this.camera.worldToLocal(center.clone());
      const depth = Math.max(0.01, -local.z);
      const shape = card.shell.geometry.parameters;
      const halfWidth = (shape.width * card.group.scale.x * focalPixels / depth) * 0.5;
      const halfHeight = (shape.height * card.group.scale.y * focalPixels / depth) * 0.5;
      const projected = center.project(this.camera);
      const screenX = rect.left + ((projected.x + 1) * 0.5) * rect.width;
      const screenY = rect.top + ((1 - projected.y) * 0.5) * rect.height;
      const dx = Math.abs(clientX - screenX) / Math.max(halfWidth, 1);
      const dy = Math.abs(clientY - screenY) / Math.max(halfHeight, 1);
      const score = Math.hypot(dx, dy);
      if (dx <= 1.15 && dy <= 1.15 && score < nearestScore) {
        nearest = card.index;
        nearestScore = score;
      }
    }
    return nearest;
  }

  handleKeyDown(event) {
    if (!this.enabled) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); this.moveBy(-1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); this.moveBy(1); }
    if (event.key === 'Home') { event.preventDefault(); this.select(0, true); }
    if (event.key === 'End') { event.preventDefault(); this.select(VISUAL_STYLES.length - 1, true); }
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.select(this.selected, true); }
  }

  moveBy(amount) {
    this.select(this.selected + amount, true, this.target + amount);
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    this.hitArea.hidden = !this.enabled;
    this.hitArea.tabIndex = this.enabled ? 0 : -1;
    if (!this.enabled) {
      this.drag = null;
      this.stopAnimation();
    }
  }

  setCamera(camera) {
    this.camera = camera;
  }

  select(index, animate = true, unwrappedTarget = null) {
    const next = wrapStyleIndex(index);
    const target = unwrappedTarget ?? this.position + shortestStyleDelta(this.position, next);
    this.notify(next);
    this.target = target;
    if (!animate) {
      this.stopAnimation();
      this.position = target;
      this.wheel.setPosition(this.position);
      return;
    }
    this.animateTo(target);
  }

  animateTo(target) {
    this.stopAnimation();
    const start = this.position;
    const distance = target - start;
    const duration = Math.min(560, 240 + Math.abs(distance) * 55);
    const started = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - (1 - progress) ** 3;
      this.position = start + distance * eased;
      this.wheel.setPosition(this.position);
      if (progress < 1) this.animationFrame = requestAnimationFrame(tick);
      else { this.position = target; this.animationFrame = null; this.wheel.setPosition(target); }
    };
    this.animationFrame = requestAnimationFrame(tick);
  }

  stopAnimation() {
    if (this.animationFrame !== null) cancelAnimationFrame(this.animationFrame);
    this.animationFrame = null;
  }

  dispose() {
    this.stopAnimation();
    this.hitArea.removeEventListener('wheel', this.handleWheel);
    this.hitArea.removeEventListener('pointerdown', this.handlePointerDown);
    this.hitArea.removeEventListener('pointermove', this.handlePointerMove);
    this.hitArea.removeEventListener('pointerup', this.handlePointerUp);
    this.hitArea.removeEventListener('pointercancel', this.handlePointerUp);
    this.hitArea.removeEventListener('keydown', this.handleKeyDown);
  }
}

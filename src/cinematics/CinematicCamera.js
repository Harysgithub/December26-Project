import * as THREE from 'three';

const clamp01 = (value) => THREE.MathUtils.clamp(value, 0, 1);
const smoothstep = (value) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};

/** Camera-only cinematic presets, advanced by ThreeApp's existing update loop. */
export class CinematicCamera {
  constructor({ camera, controls, canvas }) {
    this.camera = camera;
    this.controls = controls;
    this.canvas = canvas;
    this.duration = 3.5;
    this.active = null;
    this.unsubscribe = null;
    this.handleManualInput = () => this.stop({ restore: false });
    canvas.addEventListener('pointerdown', this.handleManualInput, true);
    canvas.addEventListener('wheel', this.handleManualInput, { capture: true, passive: true });
    canvas.addEventListener('touchstart', this.handleManualInput, { capture: true, passive: true });
  }

  setDuration(seconds) {
    this.duration = THREE.MathUtils.clamp(Number(seconds) || 3.5, 1.5, 8);
  }

  setCamera(camera) {
    this.camera = camera;
  }

  play(preset) {
    if (!['dolly', 'crane', 'orbit'].includes(preset)) return;
    if (this.active) this.stop({ restore: false });

    const target = this.controls.target.clone();
    const startPosition = this.camera.position.clone();
    const startFov = this.camera.isPerspectiveCamera ? this.camera.fov : null;
    const startViewHeight = this.camera.isOrthographicCamera ? this.camera.userData.viewHeight : null;
    const offset = startPosition.clone().sub(target);
    const distance = Math.max(offset.length(), 0.001);
    const direction = offset.clone().normalize();
    const start = { position: startPosition, target, fov: startFov };
    let endPosition = startPosition.clone();
    let endFov = startFov;
    let endViewHeight = startViewHeight;
    let path = null;

    if (preset === 'dolly') {
      const endDistance = distance * 0.56;
      endPosition = target.clone().addScaledVector(direction, endDistance);
      if (this.camera.isPerspectiveCamera) {
        endFov = THREE.MathUtils.radToDeg(2 * Math.atan((endDistance / distance) * Math.tan(THREE.MathUtils.degToRad(startFov * 0.5))));
      } else {
        endViewHeight *= endDistance / distance;
      }
    } else if (preset === 'crane') {
      const right = new THREE.Vector3().crossVectors(direction.clone().negate(), this.camera.up).normalize();
      const lowDirection = direction.clone().applyAxisAngle(right, THREE.MathUtils.degToRad(-30)).normalize();
      const craneStart = target.clone().addScaledVector(lowDirection, distance * 1.18);
      const craneEnd = target.clone().addScaledVector(direction, distance * 0.92);
      const control = craneStart.clone().lerp(craneEnd, 0.5).addScaledVector(this.camera.up, distance * 0.18);
      path = new THREE.QuadraticBezierCurve3(craneStart, control, craneEnd);
      endPosition = craneEnd;
    } else {
      const endDirection = direction.clone().applyAxisAngle(this.camera.up, THREE.MathUtils.degToRad(82)).normalize();
      endPosition = target.clone().addScaledVector(endDirection, distance);
    }

    this.active = {
      preset,
      elapsed: 0,
      duration: this.duration,
      start,
      endPosition,
      endFov,
      startViewHeight,
      endViewHeight,
      path,
    };
    this.controls.enabled = false;
  }

  update(delta) {
    if (!this.active) return;
    const sequence = this.active;
    sequence.elapsed += Math.max(0, delta);
    const progress = clamp01(sequence.elapsed / sequence.duration);
    const eased = smoothstep(progress);
    if (sequence.path) this.camera.position.copy(sequence.path.getPoint(eased));
    else this.camera.position.lerpVectors(sequence.start.position, sequence.endPosition, eased);
    if (this.camera.isPerspectiveCamera) this.camera.fov = THREE.MathUtils.lerp(sequence.start.fov, sequence.endFov, eased);
    else if (sequence.endViewHeight) this.camera.userData.viewHeight = THREE.MathUtils.lerp(sequence.startViewHeight, sequence.endViewHeight, eased);
    if (this.camera.isOrthographicCamera) {
      const halfHeight = this.camera.userData.viewHeight * 0.5;
      const halfWidth = halfHeight * this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight);
      this.camera.left = -halfWidth; this.camera.right = halfWidth;
      this.camera.top = halfHeight; this.camera.bottom = -halfHeight;
    }
    this.camera.lookAt(sequence.start.target);
    this.camera.updateProjectionMatrix();
    this.controls.target.copy(sequence.start.target);
    if (progress >= 1) this.stop({ restore: false });
  }

  stop({ restore = true } = {}) {
    if (!this.active) return;
    const { start, startViewHeight } = this.active;
    this.active = null;
    if (restore) {
      this.camera.position.copy(start.position);
      if (this.camera.isPerspectiveCamera) this.camera.fov = start.fov;
      else if (startViewHeight) {
        this.camera.userData.viewHeight = startViewHeight;
        const halfHeight = startViewHeight * 0.5;
        const halfWidth = halfHeight * this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight);
        this.camera.left = -halfWidth; this.camera.right = halfWidth;
        this.camera.top = halfHeight; this.camera.bottom = -halfHeight;
      }
      this.controls.target.copy(start.target);
      this.camera.updateProjectionMatrix();
    }
    this.controls.enabled = true;
    this.controls.update();
  }

  dispose() {
    this.stop({ restore: false });
    this.canvas.removeEventListener('pointerdown', this.handleManualInput, true);
    this.canvas.removeEventListener('wheel', this.handleManualInput, true);
    this.canvas.removeEventListener('touchstart', this.handleManualInput, true);
    this.unsubscribe?.();
  }
}

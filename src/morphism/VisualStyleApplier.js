import * as THREE from 'three';

const COLOR_KEYS = ['color', 'emissive'];

/** Applies a visual preset to a loaded model while keeping its geometry and baseline materials intact. */
export class VisualStyleApplier {
  constructor() {
    this.root = null;
    this.records = [];
  }

  capture(root) {
    this.clear();
    if (!root) return;
    this.root = root;
    root.traverse((object) => {
      if (!object.isMesh || !object.material) return;
      const targets = Array.isArray(object.material) ? object.material : [object.material];
      this.records.push({ object, targets, baseline: targets.map((material) => material.clone()) });
    });
  }

  apply(style) {
    if (!style || !this.root) return;
    for (const record of this.records) {
      record.targets.forEach((material, index) => {
        const baseline = record.baseline[index];
        material.copy(baseline);
        if (style.restore) {
          material.needsUpdate = true;
          return;
        }

        if (style.surface === 'untextured') {
          for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'bumpMap', 'displacementMap', 'alphaMap']) {
            if (key in material) material[key] = null;
          }
        }
        for (const key of COLOR_KEYS) {
          if (style[key] && material[key]?.isColor) material[key].set(style[key]);
        }
        for (const key of ['roughness', 'metalness', 'wireframe', 'transparent', 'opacity', 'depthWrite', 'emissiveIntensity']) {
          if (style[key] !== undefined && key in material) material[key] = style[key];
        }
        if (style.side === 'double') material.side = THREE.DoubleSide;
        material.needsUpdate = true;
      });
    }
  }

  clear() {
    for (const record of this.records) record.baseline.forEach((material) => material.dispose());
    this.records = [];
    this.root = null;
  }
}

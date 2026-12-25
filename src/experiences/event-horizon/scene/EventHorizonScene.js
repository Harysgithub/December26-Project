import * as THREE from 'three';
import { createOriginalLogo } from '../objects/OriginalLogo.js';

export function createEventHorizonScene(scene, onLogoTextureLoad) {
  scene.background = new THREE.Color('#03050a');
  scene.fog = new THREE.FogExp2('#03050a', 0.012);

  const hemi = new THREE.HemisphereLight(0xa7b8d4, 0x14101d, 0.9);
  hemi.position.set(0, 5, 3);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xe3e2ef, 3.1);
  key.position.set(-3.5, 4.5, 5.5);
  scene.add(key);
  const rim = new THREE.PointLight(0x9f71d5, 8, 10, 2);
  rim.position.set(2.5, 1.4, 3.5);
  scene.add(rim);
  const fill = new THREE.PointLight(0x7185c0, 2.8, 10, 2);
  fill.position.set(-3.5, -2, 2.5);
  scene.add(fill);
  const back = new THREE.DirectionalLight(0x8060b6, 1.5);
  back.position.set(1, 2, -4);
  scene.add(back);

  const logo = createOriginalLogo(onLogoTextureLoad);
  scene.add(logo);
  return { logo, model: null };
}

export async function loadThzModelIntoScene(scene) {
  const { loadThzModel } = await import('../objects/ThzModel.js');
  const model = await loadThzModel();
  scene.add(model);
  return model;
}

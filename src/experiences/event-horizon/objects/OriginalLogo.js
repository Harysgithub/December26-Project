import * as THREE from 'three';
import logoUrl from '../../../../December26 THz Assets/ChatGPT Image Dec 17, 2026, 11_04_44 PM.jpg?url';

export function createOriginalLogo(onTextureLoad) {
  const texture = new THREE.TextureLoader().load(logoUrl, () => onTextureLoad?.());
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 366 / 833), material);
  plane.name = 'Original Thoughts Horizon logo artwork';
  plane.userData.baseWidth = 1;
  return plane;
}

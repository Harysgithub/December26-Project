import * as THREE from 'three';

export function createBlackHoleStructure() {
  const group = new THREE.Group();
  group.name = 'Static event horizon study';
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.54, 48, 32),
    new THREE.MeshStandardMaterial({ color: 0x03040a, roughness: 0.2, metalness: 0.3, emissive: 0x05030a, emissiveIntensity: 0.2 }),
  );
  core.position.z = 0.18;
  group.add(core);

  const diskMaterial = new THREE.MeshStandardMaterial({
    color: 0x72569c, metalness: 0.62, roughness: 0.28,
    emissive: 0x552474, emissiveIntensity: 0.72,
  });
  const disk = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.055, 12, 96), diskMaterial);
  disk.scale.y = 0.44;
  disk.rotation.z = -0.16;
  group.add(disk);
  const outer = new THREE.Mesh(
    new THREE.TorusGeometry(1.04, 0.012, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0x8b6bb8, transparent: true, opacity: 0.62, toneMapped: false }),
  );
  outer.scale.y = 0.42;
  outer.rotation.z = -0.16;
  outer.position.z = -0.08;
  group.add(outer);
  return group;
}

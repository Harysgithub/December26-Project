import * as THREE from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import stlUrl from '../../../../December26 THz Assets/THz.stl?url';

export async function loadThzModel() {
  const response = await fetch(stlUrl);
  if (!response.ok) throw new Error(`Could not load the THz STL (${response.status}).`);

  const geometry = new STLLoader().parse(await response.arrayBuffer());
  geometry.computeBoundingBox();
  const sourceBounds = geometry.boundingBox.clone();
  const sourceDimensions = sourceBounds.getSize(new THREE.Vector3());
  const sourceCenter = sourceBounds.getCenter(new THREE.Vector3());

  // The source mesh is authored in XZ with thickness on Y. Center and orient
  // the unchanged triangles so its broad logo face looks toward the camera.
  geometry.translate(-sourceCenter.x, -sourceCenter.y, -sourceCenter.z);
  geometry.rotateX(-Math.PI / 2);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();

  const material = new THREE.MeshStandardMaterial({
    color: 0xa9a0bd,
    metalness: 0.68,
    roughness: 0.3,
    emissive: 0x180d29,
    emissiveIntensity: 0.3,
    flatShading: true,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'THz STL original geometry';
  mesh.userData.sourceTriangleCount = geometry.getAttribute('position').count / 3;
  mesh.userData.sourceDimensions = sourceDimensions.toArray();

  const model = new THREE.Group();
  model.name = 'THz STL centerpiece';
  model.add(mesh);

  // The real STL arc and letter edges become a quiet structural highlight.
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry, 24),
    new THREE.LineBasicMaterial({
      color: 0x9d7dd4,
      transparent: true,
      opacity: 0.42,
      depthTest: true,
      toneMapped: false,
    }),
  );
  edges.name = 'THz STL feature edges';
  edges.position.z = 0.0015;
  model.add(edges);
  model.userData.sourceBounds = {
    min: sourceBounds.min.toArray(),
    max: sourceBounds.max.toArray(),
  };
  return model;
}

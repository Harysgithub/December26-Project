import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

// GLTFExporter uses FileReader for Blob-to-ArrayBuffer conversion. Node's Blob
// implementation is sufficient for this texture-free CAD export.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      this.onloadend?.({ target: this });
    }).catch((error) => this.onerror?.(error));
  }
};

const require = createRequire(import.meta.url);
const sourcePath = resolve('assets/3d/exhibits/002-bike/source/originals/assembly/Assem2.STEP');
const outputPath = resolve('assets/3d/exhibits/002-bike/exports/002-bike-exhibit-v002.glb');
const reportPath = resolve('assets/3d/exhibits/002-bike/metadata/model-export.json');
const explodePath = resolve('assets/3d/exhibits/002-bike/metadata/exploded-view-layout.json');
const importLogPath = resolve('assets/3d/exhibits/002-bike/source/originals/assembly/Assem2.err');
const importOcct = require('occt-import-js');
const occt = await importOcct();
const sourceBytes = readFileSync(sourcePath);
const sourceImportWarnings = readFileSync(importLogPath, 'utf8').split(/\r?\n/).filter((line) => line.includes('WARNING')).length;
const result = occt.ReadStepFile(new Uint8Array(sourceBytes), {
  linearUnit: 'millimeter',
  linearDeflectionType: 'bounding_box_ratio',
  linearDeflection: 0.001,
  angularDeflection: 0.5,
});

if (!result.success || !result.root || !Array.isArray(result.meshes)) {
  throw new Error('The STEP importer did not return a usable assembly.');
}

const scene = new THREE.Scene();
const assembly = new THREE.Group();
assembly.name = 'Aprilia RSV4 1000';
scene.add(assembly);

const nameCounts = new Map();
const uniqueName = (name) => {
  const base = (name || 'Component').trim() || 'Component';
  const count = (nameCounts.get(base) || 0) + 1;
  nameCounts.set(base, count);
  return count === 1 ? base : `${base} (${count})`;
};

let meshCount = 0;
let vertexCount = 0;
let triangleCount = 0;
const componentNames = [];
const componentGroups = [];

function makeGeometry(sourceMesh) {
  const positions = sourceMesh.attributes?.position?.array;
  const indices = sourceMesh.index?.array;
  if (!positions?.length || !indices?.length) return null;

  const geometry = new THREE.BufferGeometry();
  const positionsMeters = Float32Array.from(positions, (value) => value * 0.001);
  geometry.setAttribute('position', new THREE.BufferAttribute(positionsMeters, 3));
  const normals = sourceMesh.attributes?.normal?.array;
  if (normals?.length === positions.length) {
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  } else {
    geometry.computeVertexNormals();
  }
  geometry.setIndex(indices);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function buildNode(sourceNode, parent) {
  const group = new THREE.Group();
  group.name = sourceNode === result.root ? 'CAD Source' : uniqueName(sourceNode.name);
  parent.add(group);

  for (const meshIndex of sourceNode.meshes || []) {
    const sourceMesh = result.meshes[meshIndex];
    if (!sourceMesh) continue;
    const geometry = makeGeometry(sourceMesh);
    if (!geometry) continue;

    const sourceColor = sourceMesh.color;
    const color = Array.isArray(sourceColor) && sourceColor.length >= 3
      ? new THREE.Color(sourceColor[0], sourceColor[1], sourceColor[2])
      : new THREE.Color(0xb8c0c8);
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.58,
      metalness: 0.12,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = sourceMesh.name || `${group.name} surface`;
    group.add(mesh);
    meshCount += 1;
    vertexCount += positionsCount(geometry);
    triangleCount += geometry.index.count / 3;
  }

  if ((sourceNode.meshes || []).length > 0) {
    componentNames.push(group.name);
    componentGroups.push({ name: group.name, group });
  }
  for (const child of sourceNode.children || []) buildNode(child, group);
  return group;
}

function positionsCount(geometry) {
  return geometry.attributes.position.count;
}

buildNode(result.root, assembly);

// STEP is already Y-up; positions are converted from millimeters in makeGeometry.
assembly.updateMatrixWorld(true);

const bounds = new THREE.Box3().setFromObject(assembly);
if (bounds.isEmpty()) throw new Error('The imported assembly has no visible geometry.');
const size = bounds.getSize(new THREE.Vector3());
const center = bounds.getCenter(new THREE.Vector3());
assembly.position.sub(center);
assembly.updateMatrixWorld(true);

const spreadDistance = Math.max(size.x, size.y, size.z) * 0.55;
const explodeComponents = componentGroups.map(({ name, group }, index) => {
  const partBounds = new THREE.Box3().setFromObject(group);
  const partCenter = partBounds.getCenter(new THREE.Vector3());
  const partSize = partBounds.getSize(new THREE.Vector3());
  const direction = partCenter.clone();
  if (direction.length() < 0.02) {
    direction.set(Math.sin(index * 2.399), 0.5, Math.cos(index * 2.399));
  }
  direction.normalize();
  return {
    name,
    centerMeters: { x: partCenter.x, y: partCenter.y, z: partCenter.z },
    sizeMeters: { x: partSize.x, y: partSize.y, z: partSize.z },
    direction: { x: direction.x, y: direction.y, z: direction.z },
    offsetMeters: {
      x: direction.x * spreadDistance,
      y: direction.y * spreadDistance,
      z: direction.z * spreadDistance,
    },
  };
});

const exporter = new GLTFExporter();
const glb = await exporter.parseAsync(scene, { binary: true, onlyVisible: true });
writeFileSync(outputPath, Buffer.from(glb));

const report = {
  name: 'Aprilia RSV4 1000',
  source: 'source/originals/assembly/Assem2.STEP',
  output: 'exports/002-bike-exhibit-v002.glb',
  format: 'glTF Binary 2.0',
  sourceUnits: 'millimeters',
  outputUnits: 'meters',
  upAxis: 'Y',
  componentOccurrences: componentNames.length,
  componentNames,
  meshCount,
  vertexCount,
  triangleCount,
  sourceImportWarnings,
  dimensionsMeters: { x: size.x, y: size.y, z: size.z },
  centeredOrigin: true,
  linearDeflection: 0.001,
  angularDeflection: 0.5,
};
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
writeFileSync(explodePath, `${JSON.stringify({
  model: '002-bike-exhibit-v002.glb',
  method: 'Move each named component group from its assembled transform along its centroid direction.',
  spreadDistanceMeters: spreadDistance,
  components: explodeComponents,
}, null, 2)}\n`);

console.log(`Wrote ${outputPath}`);
console.log(`Wrote ${explodePath}`);
console.log(`${componentNames.length} components · ${meshCount} meshes · ${triangleCount.toLocaleString()} triangles`);
console.log(`Bounds: ${size.x.toFixed(3)} × ${size.y.toFixed(3)} × ${size.z.toFixed(3)} m`);

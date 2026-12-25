import * as THREE from 'three';
import { LOGO_ARC_PIXELS, LOGO_ARC_SOURCE_SIZE } from './HorizonArcPath.js';

function interpolateSourceRadius(t) {
  const position = THREE.MathUtils.clamp(t, 0, 1) * (LOGO_ARC_PIXELS.length - 1);
  const left = Math.floor(position);
  const right = Math.min(left + 1, LOGO_ARC_PIXELS.length - 1);
  const fraction = position - left;
  const radius = THREE.MathUtils.lerp(LOGO_ARC_PIXELS[left][2], LOGO_ARC_PIXELS[right][2], fraction);
  return radius / LOGO_ARC_SOURCE_SIZE[0];
}

function createRasterTracedTube() {
  const [sourceWidth, sourceHeight] = LOGO_ARC_SOURCE_SIZE;
  const points = LOGO_ARC_PIXELS.map(([x, y]) => new THREE.Vector3(
    (x - sourceWidth / 2) / sourceWidth,
    (sourceHeight / 2 - y) / sourceWidth,
    0,
  ));
  const bounds = new THREE.Box3().setFromPoints(points);
  const center = bounds.getCenter(new THREE.Vector3());
  points.forEach((point) => point.sub(center));

  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const segments = 256;
  const radialSegments = 12;
  const frames = curve.computeFrenetFrames(segments, false);
  const positions = [];
  const indices = [];

  for (let ring = 0; ring <= segments; ring++) {
    const t = ring / segments;
    const point = curve.getPointAt(t);
    const radius = Math.max(0.0002, interpolateSourceRadius(t));
    const normal = frames.normals[ring];
    const binormal = frames.binormals[ring];

    for (let side = 0; side < radialSegments; side++) {
      const angle = (side / radialSegments) * Math.PI * 2;
      const offset = normal.clone().multiplyScalar(Math.cos(angle))
        .addScaledVector(binormal, Math.sin(angle))
        .multiplyScalar(radius);
      positions.push(point.x + offset.x, point.y + offset.y, point.z + offset.z);
    }
  }

  for (let ring = 0; ring < segments; ring++) {
    for (let side = 0; side < radialSegments; side++) {
      const a = ring * radialSegments + side;
      const b = ring * radialSegments + ((side + 1) % radialSegments);
      const c = (ring + 1) * radialSegments + ((side + 1) % radialSegments);
      const d = (ring + 1) * radialSegments + side;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

export async function createHorizonArc() {
  const material = new THREE.MeshStandardMaterial({
    color: 0x9363ed,
    metalness: 0.22,
    roughness: 0.38,
    emissive: 0x28134f,
    emissiveIntensity: 0.46,
  });
  const arc = new THREE.Mesh(createRasterTracedTube(), material);
  arc.name = 'Raster-traced Thoughts Horizon arc';
  return arc;
}

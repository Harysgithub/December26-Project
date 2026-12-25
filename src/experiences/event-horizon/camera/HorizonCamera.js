import * as THREE from 'three';

export class HorizonCamera {
  constructor(camera, renderer, objects) {
    this.camera = camera;
    this.renderer = renderer;
    this.objects = objects;
  }

  fit() {
    const width = Math.max(1, this.renderer.domElement.clientWidth);
    const height = Math.max(1, this.renderer.domElement.clientHeight);
    const aspect = width / height;
    const mobile = aspect < 0.82;
    this.camera.fov = 42;
    this.camera.aspect = aspect;
    this.camera.near = 0.1;
    this.camera.far = 100;
    this.camera.up.set(0, 1, 0);

    const { logo, model } = this.objects;
    const modelScale = mobile ? 3.55 : 4.25;
    let target = new THREE.Vector3();
    let distance = mobile ? 8.5 : 5.8;

    if (model) {
      model.scale.setScalar(modelScale);
      model.rotation.set(0.055, -0.15, -0.025);
      model.position.set(0.25, -0.05, 0);
      model.updateMatrixWorld(true);

      const bounds = new THREE.Box3().setFromObject(model);
      target = bounds.getCenter(new THREE.Vector3());
      const direction = new THREE.Vector3(0.08, 0.07, 1).normalize();
      const right = new THREE.Vector3(0, 1, 0).cross(direction).normalize();
      const up = direction.clone().cross(right).normalize();
      const verticalTangent = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
      const horizontalTangent = verticalTangent * aspect;
      const horizontalOccupancy = mobile ? 0.82 : 0.78;
      const verticalOccupancy = 0.82;
      distance = 0;

      for (let x = 0; x <= 1; x++) {
        for (let y = 0; y <= 1; y++) {
          for (let z = 0; z <= 1; z++) {
            const corner = new THREE.Vector3(
              x ? bounds.max.x : bounds.min.x,
              y ? bounds.max.y : bounds.min.y,
              z ? bounds.max.z : bounds.min.z,
            );
            const relative = corner.sub(target);
            const depth = relative.dot(direction);
            distance = Math.max(
              distance,
              depth + Math.abs(relative.dot(right)) / (horizontalTangent * horizontalOccupancy),
              depth + Math.abs(relative.dot(up)) / (verticalTangent * verticalOccupancy),
            );
          }
        }
      }

      model.userData.cameraTarget = target.toArray();
    }

    if (mobile) {
      logo.position.set(target.x, target.y + 1.95, target.z - 0.42);
      logo.scale.setScalar(1.72);
    } else {
      logo.position.set(target.x - 3.15, target.y + 1.1, target.z - 0.4);
      logo.scale.setScalar(2.08);
    }

    const direction = new THREE.Vector3(0.08, 0.07, 1).normalize();
    this.camera.position.copy(target).addScaledVector(direction, distance);
    this.camera.lookAt(target);
    this.camera.updateProjectionMatrix();
  }
}

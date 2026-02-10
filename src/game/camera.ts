import * as THREE from 'three';
import { Input } from '../engine/input';

export class Camera {
  private camera: THREE.PerspectiveCamera;
  private input: Input;
  private targetPosition: THREE.Vector3;
  private offset: THREE.Vector3;
  private lerpFactor: number = 0.05;
  private minZoom: number = 5;
  private maxZoom: number = 20;
  private currentZoom: number = 15;

  constructor(camera: THREE.PerspectiveCamera, input: Input) {
    this.camera = camera;
    this.input = input;
    this.targetPosition = new THREE.Vector3();
    this.offset = new THREE.Vector3(10, 10, 10);
  }

  update(_delta: number, target: THREE.Vector3): void {
    const zoom = this.input.getZoom();
    if (zoom !== 0) {
      this.currentZoom += zoom * 0.01;
      this.currentZoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.currentZoom));
      this.input.clearZoom();
    }

    const normalizedOffset = this.offset.clone().normalize();
    this.targetPosition.copy(target).add(normalizedOffset.multiplyScalar(this.currentZoom));

    this.camera.position.lerp(this.targetPosition, this.lerpFactor);
    this.camera.lookAt(target);
  }
}

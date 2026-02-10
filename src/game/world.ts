import * as THREE from 'three';

export class World {
  private scene: THREE.Scene;
  private ground!: THREE.Mesh;
  private grid!: THREE.GridHelper;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.createGround();
    this.createLighting();
  }

  private createGround(): void {
    const geometry = new THREE.PlaneGeometry(50, 50);
    const material = new THREE.MeshStandardMaterial({
      color: 0x3a5f0b,
      roughness: 0.8,
      metalness: 0.2
    });

    this.ground = new THREE.Mesh(geometry, material);
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    this.grid = new THREE.GridHelper(50, 50, 0x000000, 0x000000);
    this.grid.material.opacity = 0.1;
    this.grid.material.transparent = true;
    this.scene.add(this.grid);
  }

  private createLighting(): void {
    const ambient = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambient);

    const directional = new THREE.DirectionalLight(0xffffff, 1);
    directional.position.set(10, 20, 10);
    directional.castShadow = true;
    directional.shadow.mapSize.width = 2048;
    directional.shadow.mapSize.height = 2048;
    directional.shadow.camera.near = 0.5;
    directional.shadow.camera.far = 50;
    directional.shadow.camera.left = -25;
    directional.shadow.camera.right = 25;
    directional.shadow.camera.top = 25;
    directional.shadow.camera.bottom = -25;
    this.scene.add(directional);
  }

  getGroundY(): number {
    return 0;
  }
}

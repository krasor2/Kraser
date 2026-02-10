import * as THREE from 'three';
import { Terrain } from './terrain';
import { TreeNode, createTrees } from './resources/tree';
import { StoneNode, createStones } from './resources/stone';

export class World {
  private scene: THREE.Scene;
  private terrain!: Terrain;
  private trees: TreeNode[] = [];
  private stones: StoneNode[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.createTerrain();
    this.createTrees();
    this.createStones();
    this.createLighting();
  }

  private createTerrain(): void {
    this.terrain = new Terrain({
      seed: 12345,
      amplitude: 3,
      frequency: 0.1,
      size: 50,
      resolution: 64
    });
    this.scene.add(this.terrain.getMesh());
  }

  private createTrees(): void {
    this.trees = createTrees(this.terrain, 20);
    for (const tree of this.trees) {
      this.scene.add(tree.getMesh());
    }
  }

  private createStones(): void {
    this.stones = createStones(this.terrain, 15);
    for (const stone of this.stones) {
      this.scene.add(stone.getMesh());
    }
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

  getTerrain(): Terrain {
    return this.terrain;
  }

  getTrees(): TreeNode[] {
    return this.trees;
  }

  getStones(): StoneNode[] {
    return this.stones;
  }
}

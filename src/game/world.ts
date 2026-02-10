import * as THREE from 'three';
import { Terrain } from './terrain';
import { TreeNode, createTrees } from './resources/tree';
import { StoneNode, createStones } from './resources/stone';
import { Gatherable } from './resources/gatherable';
import { Stockpile } from './entities/stockpile';
import { Tribesman } from './entities/tribesman';
import { Workbench } from './entities/workbench';

export class World {
  private scene: THREE.Scene;
  private terrain!: Terrain;
  private trees: TreeNode[] = [];
  private stones: StoneNode[] = [];
  private stockpile!: Stockpile;
  private tribesman!: Tribesman;
  private miner!: Tribesman;
  private workbenches: Workbench[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.createTerrain();
    this.createTrees();
    this.createStones();
    this.createStockpile();
    this.createTribesman();
    this.createMiner();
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

  private createStockpile(): void {
    // Stockpile at center of map
    this.stockpile = new Stockpile(0, 0, this.terrain);
    this.scene.add(this.stockpile.getMesh());
  }

  private createTribesman(): void {
    // Tribesman (Lumberjack) positioned near stockpile (5 units away)
    this.tribesman = new Tribesman(
      () => this.getGatherables(),  // Provider function
      this.stockpile,
      this.terrain,
      { x: 5, z: 0 },
      'wood'  // Target resource type
    );
    this.scene.add(this.tribesman.getMesh());
  }

  private createMiner(): void {
    // Miner positioned on opposite side of stockpile (-8 units away)
    this.miner = new Tribesman(
      () => this.getGatherables(),  // Provider function
      this.stockpile,
      this.terrain,
      { x: -8, z: 0 },
      'stone'  // Target resource type
    );
    this.scene.add(this.miner.getMesh());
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

  /**
   * Provider function - returns fresh gatherables array each call
   * Used by Tribesman and Miner to find nearest resources
   */
  getGatherables(): Gatherable[] {
    return [...this.trees, ...this.stones];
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

  getStockpile(): Stockpile {
    return this.stockpile;
  }

  getTribesman(): Tribesman {
    return this.tribesman;
  }

  getMiner(): Tribesman {
    return this.miner;
  }

  addWorkbench(workbench: Workbench): void {
    this.workbenches.push(workbench);
    this.scene.add(workbench.getMesh());
  }

  getWorkbenches(): Workbench[] {
    return this.workbenches;
  }

  /**
   * Get all worker NPCs for iteration
   * Defensive: filters out undefined workers for type safety
   */
  getWorkers(): Tribesman[] {
    return [this.tribesman, this.miner].filter((w): w is Tribesman => w !== undefined);
  }
}

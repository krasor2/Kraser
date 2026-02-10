import * as THREE from 'three';
import { Terrain } from '../terrain';
import { Gatherable, GatherResult } from './gatherable';

export const GATHER_RANGE = 2.0; // units

/**
 * Seeded pseudo-random hash function for deterministic tree placement
 */
function seededRandom(x: number, z: number, seed: number): number {
  const sin1 = Math.sin(x * 12.9898 + z * 78.233 + seed * 0.5);
  const sin2 = Math.sin(x * 4.1414 + z * 9.1516 + seed * 0.7);
  const sin3 = Math.sin(x * 2.6655 + z * 7.3589 + seed * 0.3);
  
  const value = (sin1 + sin2 * 0.5 + sin3 * 0.25) / 1.75;
  return (value + 1) / 2;
}

/**
 * Tree node that can be gathered by the player
 */
export class TreeNode implements Gatherable {
  private mesh: THREE.Group;
  private isCollectedFlag: boolean = false;
  private tmpVec: THREE.Vector3 = new THREE.Vector3();

  constructor(x: number, z: number, terrain: Terrain) {
    this.mesh = this.createTreeMesh(x, z, terrain);
  }

  /**
   * Create the tree mesh (cylinder trunk + cone foliage)
   */
  private createTreeMesh(x: number, z: number, terrain: Terrain): THREE.Group {
    const group = new THREE.Group();
    
    // Get terrain height at the correct (x, z) position
    const terrainHeight = terrain.getHeightAt(x, z);
    
    // Use seeded random for variation based on x, z position
    const rand = seededRandom(x, z, terrain.getSeed());
    
    // Tree dimensions with variation
    const trunkHeight = 0.5 + rand * 0.5; // 0.5-1
    const trunkRadius = 0.2;
    const foliageHeight = 1.5 + rand * 0.5; // 1.5-2
    const foliageRadius = 0.5 + rand * 0.3; // 0.5-0.8
    
    // Create trunk (brown cylinder)
    const trunkGeometry = new THREE.CylinderGeometry(
      trunkRadius * 0.7,
      trunkRadius,
      trunkHeight,
      8
    );
    const trunkMaterial = new THREE.MeshStandardMaterial({
      color: 0x5c4033,
      roughness: 0.9,
      metalness: 0.1
    });
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    trunk.position.y = trunkHeight / 2;
    group.add(trunk);
    
    // Create foliage (green cone)
    const foliageGeometry = new THREE.ConeGeometry(foliageRadius, foliageHeight, 8);
    const foliageMaterial = new THREE.MeshStandardMaterial({
      color: 0x228b22,
      roughness: 0.8,
      metalness: 0.1
    });
    const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
    foliage.castShadow = true;
    foliage.receiveShadow = true;
    foliage.position.y = trunkHeight + foliageHeight / 2;
    group.add(foliage);
    
    // Position the entire tree group on terrain at correct (x, z)
    group.position.set(x, terrainHeight, z);
    
    return group;
  }

  /**
   * Check if tree can be gathered based on distance to player
   */
  public canGather(range: number, playerPos: THREE.Vector3): boolean {
    if (this.isCollectedFlag) return false;
    
    this.mesh.updateMatrixWorld(true);
    this.mesh.getWorldPosition(this.tmpVec);
    const distance = this.tmpVec.distanceTo(playerPos);
    return distance < range;
  }

  /**
   * Get the gather range for this resource
   */
  public get gatherRange(): number {
    return GATHER_RANGE;
  }

  /**
   * Get the resource type identifier
   */
  public get resourceType(): string {
    return 'wood';
  }

  /**
   * Get the amount of resource gathered
   */
  public get resourceAmount(): number {
    return 1;
  }

  /**
   * Mark tree as collected and return the gather result
   */
  public gather(): GatherResult {
    this.isCollectedFlag = true;
    return {
      resourceType: 'wood',
      amount: 1,
      position: this.getWorldPosition(),
      gatherIcon: '🪵',
      inspectText: 'Tree\nGives: Wood'
    };
  }

  /**
   * Get whether tree is already collected
   */
  public get isCollected(): boolean {
    return this.isCollectedFlag;
  }

  /**
   * Get the tree mesh for adding to scene
   */
  public getMesh(): THREE.Group {
    return this.mesh;
  }

  /**
   * Get world position for popup positioning
   */
  public getWorldPosition(): THREE.Vector3 {
    this.mesh.updateMatrixWorld(true);
    this.mesh.getWorldPosition(this.tmpVec);
    return this.tmpVec.clone();
  }

  /**
   * Get the emoji icon for radial menu gather action
   */
  public get gatherIcon(): string {
    return '🪵';
  }

  /**
   * Get the text shown when inspecting this resource
   */
  public get inspectText(): string {
    return 'Tree\nGives: Wood';
  }

  /**
   * Remove mesh from parent (scene)
   */
  public removeFromScene(): void {
    if (this.mesh.parent) {
      this.mesh.parent.remove(this.mesh);
    }
  }
}

/**
 * Create multiple trees with seeded random placement
 */
export function createTrees(terrain: Terrain, count: number): TreeNode[] {
  const trees: TreeNode[] = [];
  const terrainSize = 50;
  const seed = terrain.getSeed();
  
  for (let i = 0; i < count; i++) {
    // Use seeded random to determine x and z positions
    const randX = seededRandom(i, 0, seed);
    const randZ = seededRandom(0, i, seed);
    
    // Map to terrain bounds (keep within -terrainSize/2 to terrainSize/2)
    const x = (randX - 0.5) * (terrainSize - 4);
    const z = (randZ - 0.5) * (terrainSize - 4);
    
    // Create tree with correct (x, z) position - height calculated at actual position
    const tree = new TreeNode(x, z, terrain);
    
    trees.push(tree);
  }
  
  return trees;
}

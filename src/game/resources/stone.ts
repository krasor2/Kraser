import * as THREE from 'three';
import { Terrain } from '../terrain';
import { Gatherable, GatherResult } from './gatherable';

export const STONE_GATHER_RANGE = 2.0; // units

/**
 * Seeded pseudo-random hash function for deterministic stone placement
 */
function seededRandom(x: number, z: number, seed: number): number {
  const sin1 = Math.sin(x * 12.9898 + z * 78.233 + seed * 0.5);
  const sin2 = Math.sin(x * 4.1414 + z * 9.1516 + seed * 0.7);
  const sin3 = Math.sin(x * 2.6655 + z * 7.3589 + seed * 0.3);
  
  const value = (sin1 + sin2 * 0.5 + sin3 * 0.25) / 1.75;
  return (value + 1) / 2;
}

/**
 * Stone node that can be gathered by the player
 */
export class StoneNode implements Gatherable {
  private mesh: THREE.Group;
  private isCollectedFlag: boolean = false;
  private tmpVec: THREE.Vector3 = new THREE.Vector3();

  constructor(x: number, z: number, terrain: Terrain) {
    this.mesh = this.createStoneMesh(x, z, terrain);
  }

  /**
   * Create the stone mesh (irregular rock shape)
   */
  private createStoneMesh(x: number, z: number, terrain: Terrain): THREE.Group {
    const group = new THREE.Group();
    
    // Get terrain height at the correct (x, z) position
    const terrainHeight = terrain.getHeightAt(x, z);
    
    // Use seeded random for variation based on x, z position
    const rand = seededRandom(x, z, terrain.getSeed());
    
    // Stone dimensions with variation
    const stoneHeight = 0.4 + rand * 0.4; // 0.4-0.8
    const stoneRadius = 0.3 + rand * 0.3; // 0.3-0.6
    
    // Create irregular rock shape using icosahedron
    const stoneGeometry = new THREE.IcosahedronGeometry(stoneRadius, 0);
    const stoneMaterial = new THREE.MeshStandardMaterial({
      color: 0x808080,
      roughness: 0.9,
      metalness: 0.1,
      flatShading: true
    });
    const stone = new THREE.Mesh(stoneGeometry, stoneMaterial);
    stone.castShadow = true;
    stone.receiveShadow = true;
    stone.position.y = stoneHeight / 2;
    
    // Add scale variation for irregularity
    stone.scale.set(
      1.0 + seededRandom(x, z, 42) * 0.3,
      0.7 + seededRandom(x, z, 43) * 0.3,
      1.0 + seededRandom(x, z, 44) * 0.3
    );
    
    group.add(stone);
    
    // Position the entire stone group on terrain at correct (x, z)
    group.position.set(x, terrainHeight, z);
    
    return group;
  }

  /**
   * Check if stone can be gathered based on distance to player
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
    return STONE_GATHER_RANGE;
  }

  /**
   * Get the resource type identifier
   */
  public get resourceType(): string {
    return 'stone';
  }

  /**
   * Get the amount of resource gathered
   */
  public get resourceAmount(): number {
    return 1;
  }

  /**
   * Mark stone as collected and return the gather result
   */
  public gather(): GatherResult {
    this.isCollectedFlag = true;
    return {
      resourceType: 'stone',
      amount: 1,
      position: this.getWorldPosition(),
      gatherIcon: '🪨',
      inspectText: 'Stone\nGives: Rock'
    };
  }

  /**
   * Get whether stone is already collected
   */
  public get isCollected(): boolean {
    return this.isCollectedFlag;
  }

  /**
   * Get the stone mesh for adding to scene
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
    return '🪨';
  }

  /**
   * Get the text shown when inspecting this resource
   */
  public get inspectText(): string {
    return 'Stone\nGives: Rock';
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
 * Create multiple stones with seeded random placement
 */
export function createStones(terrain: Terrain, count: number): StoneNode[] {
  const stones: StoneNode[] = [];
  const terrainSize = 50;
  const seed = terrain.getSeed();
  
  for (let i = 0; i < count; i++) {
    // Use seeded random to determine x and z positions
    const randX = seededRandom(i + 1000, 0, seed); // Offset to avoid tree positions
    const randZ = seededRandom(0, i + 1000, seed);
    
    // Map to terrain bounds (keep within -terrainSize/2 to terrainSize/2)
    const x = (randX - 0.5) * (terrainSize - 4);
    const z = (randZ - 0.5) * (terrainSize - 4);
    
    // Create stone with correct (x, z) position - height calculated at actual position
    const stone = new StoneNode(x, z, terrain);
    
    stones.push(stone);
  }
  
  return stones;
}

import * as THREE from 'three';
import { Gatherable } from '../resources/gatherable';
import { Terrain } from '../terrain';
import { Stockpile } from './stockpile';

/**
 * Tribesman NPC States
 */
export type TribesmanState = 'Idle' | 'GoToTarget' | 'Gather' | 'GoToStockpile' | 'Deposit';

/**
 * Tribesman - NPC that performs lumberjack job
 * Operates on Gatherable[] with resourceType === "wood" filter
 */
export class Tribesman {
  private mesh: THREE.Group;
  private getGatherables: () => Gatherable[];
  private stockpile: Stockpile;
  private terrain: Terrain;

  // FSM State
  private state: TribesmanState = 'Idle';
  private jobActive: boolean = false;

  // Navigation
  private targetGatherable: Gatherable | null = null;
  private moveSpeed: number = 3;
  private gatherRange: number = 2.5;
  private stockpileRange: number = 3;

  // Gathering
  private carriedResources: Map<string, number> = new Map();
  private readonly CARRY_CAPACITY: number = 3;
  private gatherTimer: number = 0;
  private readonly GATHER_DURATION: number = 1.0; // seconds

  // Temp vectors
  private tmpVec: THREE.Vector3 = new THREE.Vector3();

  constructor(
    getGatherables: () => Gatherable[],
    stockpile: Stockpile,
    terrain: Terrain,
    position: { x: number; z: number }
  ) {
    this.getGatherables = getGatherables;
    this.stockpile = stockpile;
    this.terrain = terrain;
    this.mesh = this.createTribesmanMesh(position.x, position.z);
  }

  /**
   * Create the tribesman mesh (simple humanoid figure)
   */
  private createTribesmanMesh(x: number, z: number): THREE.Group {
    const group = new THREE.Group();

    const terrainHeight = this.terrain.getHeightAt(x, z);

    // Body (cylinder)
    const bodyGeometry = new THREE.CylinderGeometry(0.3, 0.3, 1.2, 8);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0x4169E1, // Royal blue - distinct from player (red)
      roughness: 0.7,
      metalness: 0.2
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.6;
    body.castShadow = true;
    group.add(body);

    // Head (sphere)
    const headGeometry = new THREE.SphereGeometry(0.25, 8, 8);
    const headMaterial = new THREE.MeshStandardMaterial({
      color: 0xFFE4C4, // Skin tone
      roughness: 0.8
    });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 1.35;
    head.castShadow = true;
    group.add(head);

    // Hat (cone - lumberjack style)
    const hatGeometry = new THREE.ConeGeometry(0.3, 0.3, 8);
    const hatMaterial = new THREE.MeshStandardMaterial({
      color: 0x8B4513, // Brown
      roughness: 0.9
    });
    const hat = new THREE.Mesh(hatGeometry, hatMaterial);
    hat.position.y = 1.6;
    group.add(hat);

    // Axe (simple representation)
    const axeHandleGeometry = new THREE.BoxGeometry(0.08, 0.6, 0.08);
    const axeHandleMaterial = new THREE.MeshStandardMaterial({ color: 0xDEB887 });
    const axeHandle = new THREE.Mesh(axeHandleGeometry, axeHandleMaterial);
    axeHandle.position.set(0.4, 0.8, 0);
    axeHandle.rotation.z = Math.PI / 4;
    group.add(axeHandle);

    const axeBladeGeometry = new THREE.BoxGeometry(0.15, 0.2, 0.08);
    const axeBladeMaterial = new THREE.MeshStandardMaterial({ color: 0x708090 });
    const axeBlade = new THREE.Mesh(axeBladeGeometry, axeBladeMaterial);
    axeBlade.position.set(0.55, 1.05, 0);
    group.add(axeBlade);

    group.position.set(x, terrainHeight, z);
    return group;
  }

  /**
   * Toggle job on/off
   */
  toggleJob(): void {
    this.jobActive = !this.jobActive;
    if (!this.jobActive) {
      this.state = 'Idle';
      this.targetGatherable = null;
    }
  }

  /**
   * Check if job is active
   */
  isJobActive(): boolean {
    return this.jobActive;
  }

  /**
   * Get current state for UI display
   */
  getState(): TribesmanState {
    return this.state;
  }

  /**
   * Get carried wood amount
   */
  getCarriedWood(): number {
    return this.carriedResources.get('wood') ?? 0;
  }

  /**
   * Get tribesman mesh
   */
  getMesh(): THREE.Group {
    return this.mesh;
  }

  /**
   * Get world position
   */
  getPosition(): THREE.Vector3 {
    this.mesh.updateMatrixWorld(true);
    this.mesh.getWorldPosition(this.tmpVec);
    return this.tmpVec.clone();
  }

  /**
   * Find nearest uncollected wood gatherable
   */
  private findNearestWoodGatherable(): Gatherable | null {
    const gatherables = this.getGatherables();
    let nearest: Gatherable | null = null;
    let minDist = Infinity;
    const myPos = this.getPosition();

    for (const g of gatherables) {
      if (g.resourceType === 'wood' && !g.isCollected) {
        const dx = myPos.x - g.getWorldPosition().x;
        const dz = myPos.z - g.getWorldPosition().z;
        const dist = Math.hypot(dx, dz);
        if (dist < minDist) {
          minDist = dist;
          nearest = g;
        }
      }
    }

    return nearest;
  }

  /**
   * Update tribesman behavior each frame
   */
  update(delta: number): void {
    switch (this.state) {
      case 'Idle':
        this.updateIdle(delta);
        break;
      case 'GoToTarget':
        this.updateGoToTarget(delta);
        break;
      case 'Gather':
        this.updateGather(delta);
        break;
      case 'GoToStockpile':
        this.updateGoToStockpile(delta);
        break;
      case 'Deposit':
        this.updateDeposit(delta);
        break;
    }
  }

  /**
   * Idle state - wait for job activation or valid target
   */
  private updateIdle(_delta: number): void {
    if (!this.jobActive) return;

    // Try to find a target
    const target = this.findNearestWoodGatherable();
    if (target) {
      this.targetGatherable = target;
      this.state = 'GoToTarget';
    }
    // If no target, stay Idle
  }

  /**
   * GoToTarget state - move toward tree
   */
  private updateGoToTarget(delta: number): void {
    if (!this.jobActive) {
      this.state = 'Idle';
      return;
    }

    // Re-check if target is still valid
    if (!this.targetGatherable || this.targetGatherable.isCollected) {
      this.targetGatherable = this.findNearestWoodGatherable();
      if (!this.targetGatherable) {
        this.state = 'Idle';
        return;
      }
    }

    // Move toward target
    const myPos = this.getPosition();
    const targetPos = this.targetGatherable.getWorldPosition();
    const dx = targetPos.x - myPos.x;
    const dz = targetPos.z - myPos.z;
    const distance = Math.hypot(dx, dz);

    if (distance < this.gatherRange) {
      // Reached target, start gathering
      this.state = 'Gather';
      this.gatherTimer = 0;
    } else {
      // Move toward target
      const dx = targetPos.x - myPos.x;
      const dz = targetPos.z - myPos.z;
      this.mesh.position.x += dx * this.moveSpeed * delta;
      this.mesh.position.z += dz * this.moveSpeed * delta;
      this.mesh.position.y = this.terrain.getHeightAt(this.mesh.position.x, this.mesh.position.z);

      // Face target
      this.mesh.lookAt(targetPos.x, this.mesh.position.y, targetPos.z);
    }
  }

  /**
   * Gather state - collect wood from tree
   */
  private updateGather(delta: number): void {
    if (!this.jobActive) {
      this.state = 'Idle';
      return;
    }

    // Re-check target validity
    if (!this.targetGatherable || this.targetGatherable.isCollected) {
      // Target gone, find new one or go to stockpile
      if (this.hasCarriedResources()) {
        this.state = 'GoToStockpile';
      } else {
        this.state = 'Idle';
      }
      return;
    }

    // Wait for gather to complete
    this.gatherTimer += delta;
    if (this.gatherTimer >= this.GATHER_DURATION) {
      // Gather complete
      const result = this.targetGatherable.gather();
      this.targetGatherable.removeFromScene();
      const current = this.carriedResources.get(result.resourceType) ?? 0;
      this.carriedResources.set(result.resourceType, current + result.amount);
      this.targetGatherable = null;

      // Go to stockpile if full, otherwise find next tree
      if (this.getTotalCarried() >= this.CARRY_CAPACITY) {
        this.state = 'GoToStockpile';
      } else {
        this.state = 'Idle'; // Will find new target in Idle
      }
    }
  }

  /**
   * GoToStockpile state - carry wood to stockpile
   */
  private updateGoToStockpile(delta: number): void {
    if (!this.jobActive && !this.hasCarriedResources()) {
      this.state = 'Idle';
      return;
    }

    // Use mesh.position for consistent 2D XZ distance
    const dx = this.stockpile.getWorldPosition().x - this.mesh.position.x;
    const dz = this.stockpile.getWorldPosition().z - this.mesh.position.z;
    const distance = Math.hypot(dx, dz);

    if (distance < this.stockpileRange) {
      // Reached stockpile
      this.state = 'Deposit';
    } else {
      // Move toward stockpile
      this.mesh.position.x += dx * this.moveSpeed * delta;
      this.mesh.position.z += dz * this.moveSpeed * delta;
      this.mesh.position.y = this.terrain.getHeightAt(this.mesh.position.x, this.mesh.position.z);

      // Face stockpile
      const stockpilePos = this.stockpile.getWorldPosition();
      this.mesh.lookAt(stockpilePos.x, this.mesh.position.y, stockpilePos.z);
    }
  }

  /**
   * Deposit state - transfer all carried resources to stockpile
   */
  private updateDeposit(_delta: number): void {
    for (const [resourceType, amount] of this.carriedResources) {
      this.stockpile.add(resourceType, amount);
    }
    this.carriedResources.clear();

    // Return to work if job still active, otherwise Idle
    if (this.jobActive) {
      this.state = 'GoToTarget';
    } else {
      this.state = 'Idle';
    }
  }

  /**
   * Check if carrying any resources
   */
  private hasCarriedResources(): boolean {
    return this.carriedResources.size > 0;
  }

  /**
   * Get total amount of all carried resources
   */
  private getTotalCarried(): number {
    let total = 0;
    for (const amount of this.carriedResources.values()) {
      total += amount;
    }
    return total;
  }
}

import * as THREE from 'three';
import { Terrain } from '../terrain';

/**
 * Stockpile - Entity that stores resources collected by NPCs
 * Has its own storage (Map), separate from player inventory
 */
export class Stockpile {
  private mesh: THREE.Group;
  private storage: Map<string, number> = new Map();
  private tmpVec: THREE.Vector3 = new THREE.Vector3();

  constructor(x: number, z: number, terrain: Terrain) {
    this.mesh = this.createStockpileMesh(x, z, terrain);
  }

  /**
   * Create the stockpile mesh (wooden box structure)
   */
  private createStockpileMesh(x: number, z: number, terrain: Terrain): THREE.Group {
    const group = new THREE.Group();

    const terrainHeight = terrain.getHeightAt(x, z);

    // Main storage box (brown wooden structure)
    const boxGeometry = new THREE.BoxGeometry(2, 1.5, 2);
    const boxMaterial = new THREE.MeshStandardMaterial({
      color: 0x8B4513,
      roughness: 0.9,
      metalness: 0.1
    });
    const box = new THREE.Mesh(boxGeometry, boxMaterial);
    box.position.y = 0.75;
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);

    // Log posts on corners
    const postGeometry = new THREE.CylinderGeometry(0.1, 0.1, 2, 8);
    const postMaterial = new THREE.MeshStandardMaterial({
      color: 0x5c4033,
      roughness: 0.9,
      metalness: 0.1
    });

    const postPositions = [
      { x: -0.9, z: -0.9 },
      { x: 0.9, z: -0.9 },
      { x: -0.9, z: 0.9 },
      { x: 0.9, z: 0.9 }
    ];

    for (const pos of postPositions) {
      const post = new THREE.Mesh(postGeometry, postMaterial);
      post.position.set(pos.x, 1, pos.z);
      post.castShadow = true;
      group.add(post);
    }

    // Cross beam on top
    const beamGeometry = new THREE.BoxGeometry(2.2, 0.15, 0.15);
    const beamMaterial = new THREE.MeshStandardMaterial({
      color: 0x5c4033,
      roughness: 0.9,
      metalness: 0.1
    });

    const beam1 = new THREE.Mesh(beamGeometry, beamMaterial);
    beam1.position.set(0, 2, 0);
    group.add(beam1);

    const beam2 = new THREE.Mesh(beamGeometry, beamMaterial);
    beam2.rotation.y = Math.PI / 2;
    beam2.position.set(0, 2, 0);
    group.add(beam2);

    group.position.set(x, terrainHeight, z);
    return group;
  }

  /**
   * Add resources to stockpile
   */
  add(resourceType: string, amount: number): void {
    const current = this.storage.get(resourceType) ?? 0;
    this.storage.set(resourceType, current + amount);
  }

  /**
   * Add wood to the stockpile (convenience wrapper)
   */
  addWood(amount: number): void {
    this.add('wood', amount);
  }

  /**
   * Get amount of resources in stockpile
   */
  get(resourceType: string): number {
    return this.storage.get(resourceType) ?? 0;
  }

  /**
   * Get amount of wood in stockpile (convenience wrapper)
   */
  getWood(): number {
    return this.get('wood');
  }

  /**
   * Get the stockpile mesh for adding to scene
   */
  getMesh(): THREE.Group {
    return this.mesh;
  }

  /**
   * Get world position for NPC navigation
   */
  getWorldPosition(): THREE.Vector3 {
    this.mesh.updateMatrixWorld(true);
    this.mesh.getWorldPosition(this.tmpVec);
    return this.tmpVec.clone();
  }
}

import * as THREE from 'three';

/**
 * Result of a gather action - contains all data needed for inventory, popup, audio
 */
export type GatherResult = {
  resourceType: string;
  amount: number;
  position: THREE.Vector3;
  gatherIcon: string;
  inspectText: string;
};

/**
 * ResourceType - Type-safe resource identifiers
 */
export type ResourceType = 'wood' | 'stone';

/**
 * Gatherable - Interface for all resources that can be gathered
 * Implementing this interface allows automatic integration with RadialMenu and Player
 */
export interface Gatherable {
  /**
   * Check if the resource can be gathered based on distance to player
   */
  canGather(range: number, playerPos: THREE.Vector3): boolean;

  /**
   * Get the gather range for this resource type
   */
  get gatherRange(): number;

  /**
   * Get the resource type identifier (e.g., 'wood', 'stone')
   */
  get resourceType(): string;

  /**
   * Get the amount of resource gathered
   */
  get resourceAmount(): number;

  /**
   * Mark the resource as gathered and return the result
   */
  gather(): GatherResult;

  /**
   * Get whether the resource is already collected
   */
  get isCollected(): boolean;

  /**
   * Get the mesh for rendering and raycasting
   */
  getMesh(): THREE.Group;

  /**
   * Get world position for popup positioning
   */
  getWorldPosition(): THREE.Vector3;

  /**
   * Get the emoji icon for radial menu gather action
   */
  get gatherIcon(): string;

  /**
   * Get the text shown when inspecting this resource
   */
  get inspectText(): string;

  /**
   * Remove mesh from parent (scene)
   */
  removeFromScene(): void;
}

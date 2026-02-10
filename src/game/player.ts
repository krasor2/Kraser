import * as THREE from 'three';
import { Input } from '../engine/input';
import { Terrain } from './terrain';
import { TreeNode } from './resources/tree';
import { StoneNode } from './resources/stone';
import { Gatherable } from './resources/gatherable';
import { Tribesman } from './entities/tribesman';
import { inventory } from './inventory';
import { audio } from '../audio/audio';
import { PopupManager } from '../ui/popup';
import { RadialMenu } from '../ui/radialMenu';

// Visual effect constants
const SELECTION_SCALE = 1.08;
const SELECTION_LERP_SPEED = 5;
const HOVER_EMISSIVE = 0x114411;
const NEARBY_EMISSIVE = 0x081008;
const HOVER_LERP_SPEED = 8;
const NEARBY_LERP_SPEED = 4;

export class Player {
  private mesh: THREE.Mesh;
  private velocity: THREE.Vector3 = new THREE.Vector3();
  private acceleration: number = 15;
  private maxSpeed: number = 8;
  private friction: number = 10;
  private input: Input;
  private terrain: Terrain;
  private startPosition: THREE.Vector3;
  private terrainSize: number;
  private trees: TreeNode[];
  private stones: StoneNode[];
  private popupManager?: PopupManager;
  private radialMenu?: RadialMenu;
  private camera: THREE.Camera;
  private tribesman?: Tribesman;
  private miner?: Tribesman;

  // Selection state (still tree-specific for now, could be generic later)
  private selectedTree: TreeNode | null = null;
  private raycaster: THREE.Raycaster = new THREE.Raycaster();
  private mouse: THREE.Vector2 = new THREE.Vector2();
  private canvas: HTMLCanvasElement;

  // Generic hover state - single Gatherable instead of per-type
  private hoveredResource: Gatherable | null = null;

  // Generic visual state tracking for all Gatherables
  private originalMaterials: Map<Gatherable, THREE.MeshStandardMaterial[]> = new Map();

  // Tree-specific scale tracking (trees have scale effect, stones don't)
  private treeOriginalScales: Map<TreeNode, THREE.Vector3> = new Map();

  // Stable DOM listener references
  private readonly onCanvasMouseMove = (event: MouseEvent): void => this.onMouseMove(event);

  // Toggle range for L key
  private readonly TOGGLE_RANGE = 3.5;

  constructor(scene: THREE.Scene, input: Input, groundY: number, terrain: Terrain, terrainSize: number = 50, trees: TreeNode[] = [], stones: StoneNode[] = [], popupManager?: PopupManager, camera?: THREE.Camera, canvas?: HTMLCanvasElement, tribesman?: Tribesman, miner?: Tribesman) {
    this.input = input;
    this.terrain = terrain;
    this.terrainSize = terrainSize;
    this.trees = trees;
    this.stones = stones;
    this.popupManager = popupManager;
    this.camera = camera || new THREE.Camera();
    this.canvas = canvas || document.createElement('canvas');
    this.tribesman = tribesman;
    this.miner = miner;

    // Setup radial menu if canvas is provided
    if (this.canvas) {
      this.radialMenu = new RadialMenu(this.camera, this.canvas, {
        getGatherables: () => [...this.trees, ...this.stones],
        getPlayerPosition: () => this.mesh.position
      });
      this.setupRadialMenuCallbacks();
    }

    // Setup hover detection
    this.canvas.addEventListener('mousemove', this.onCanvasMouseMove);

    // Initialize visual state for all gatherables
    this.initializeVisualState();

    const geometry = new THREE.BoxGeometry(1, 2, 1);
    const material = new THREE.MeshStandardMaterial({
      color: 0xff4444,
      roughness: 0.5,
      metalness: 0.5
    });

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.set(0, groundY, 0);
    this.mesh.castShadow = true;
    this.startPosition = this.mesh.position.clone();

    scene.add(this.mesh);
  }

  /**
   * Initialize visual state tracking for all gatherables (trees + stones)
   */
  private initializeVisualState(): void {
    // Process trees
    for (const tree of this.trees) {
      if (!tree.isCollected) {
        const mesh = tree.getMesh();
        this.treeOriginalScales.set(tree, mesh.scale.clone());

        // Find all MeshStandardMaterials via traverse
        const materials = this.findMaterials(mesh);
        if (materials.length > 0) {
          this.originalMaterials.set(tree, materials);
        }
      }
    }

    // Process stones
    for (const stone of this.stones) {
      if (!stone.isCollected) {
        const mesh = stone.getMesh();
        // Find all MeshStandardMaterials via traverse
        const materials = this.findMaterials(mesh);
        if (materials.length > 0) {
          this.originalMaterials.set(stone, materials);
        }
      }
    }
  }

  /**
   * Find all MeshStandardMaterials in a mesh hierarchy via traverse
   */
  private findMaterials(mesh: THREE.Object3D): THREE.MeshStandardMaterial[] {
    const materials: THREE.MeshStandardMaterial[] = [];
    mesh.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        materials.push(child.material);
      }
    });
    return materials;
  }

  /**
   * Handle mouse move for hover detection
   */
  private onMouseMove(event: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  /**
   * Get all uncollected gatherables as a flat array
   */
  private getGatherables(): Gatherable[] {
    return [...this.trees, ...this.stones];
  }

  /**
   * Update hover detection using raycaster - generic for all Gatherable types
   */
  private updateHoverDetection(): void {
    this.raycaster.setFromCamera(this.mouse, this.camera);

    // Collect all meshes via getGatherables()
    const meshes: THREE.Object3D[] = [];
    for (const g of this.getGatherables()) {
      if (!g.isCollected) meshes.push(g.getMesh());
    }

    const intersects = this.raycaster.intersectObjects(meshes, true);

    // Reset hover state
    this.hoveredResource = null;

    if (intersects.length > 0) {
      const hoveredObject = intersects[0].object;

      // Check all gatherables
      for (const g of this.getGatherables()) {
        if (!g.isCollected && this.isMeshChildOf(g.getMesh(), hoveredObject)) {
          if (g.canGather(g.gatherRange, this.mesh.position)) {
            this.hoveredResource = g;
            return;
          }
        }
      }
    }
  }

  /**
   * Update visual highlight for selected tree (gentle scale effect) - tree-specific
   */
  private updateSelectionHighlight(delta: number): void {
    const targetScale = this.selectedTree ? SELECTION_SCALE : 1.0;

    for (const tree of this.trees) {
      if (!tree.isCollected && tree !== this.hoveredResource && tree !== this.selectedTree) {
        const mesh = tree.getMesh();
        const originalScale = this.treeOriginalScales.get(tree);

        if (originalScale) {
          // Smoothly lerp scale
          mesh.scale.lerp(originalScale.clone().multiplyScalar(targetScale), SELECTION_LERP_SPEED * delta);
        }
      }
    }
  }

  /**
   * Update visual highlight for hovered resources (subtle emissive glow) - generic
   */
  private updateHoverHighlight(delta: number): void {
    const targetEmissive = new THREE.Color(HOVER_EMISSIVE);

    // Reset all gatherables that are NOT hovered
    for (const g of this.getGatherables()) {
      if (!g.isCollected && g !== this.hoveredResource && g !== this.selectedTree) {
        const materials = this.originalMaterials.get(g);
        if (materials) {
          for (const mat of materials) {
            mat.emissive.lerp(new THREE.Color(0x000000), HOVER_LERP_SPEED * delta);
          }
        }
      }
    }

    // Apply hover effect to hovered resource
    if (this.hoveredResource && this.hoveredResource !== this.selectedTree) {
      const materials = this.originalMaterials.get(this.hoveredResource);
      if (materials) {
        for (const mat of materials) {
          mat.emissive.lerp(targetEmissive, HOVER_LERP_SPEED * delta);
        }
      }
    }
  }

  /**
   * Update near-range hints for resources within gather range (subtle pulsing emissive) - generic
   */
  private updateNearbyHints(delta: number): void {
    const time = Date.now() * 0.001;
    const pulseAmount = (Math.sin(time * 2) * 0.5 + 0.5) * 0.3; // Gentle pulse 0-0.3

    const baseColor = new THREE.Color(NEARBY_EMISSIVE);
    const pulseColor = new THREE.Color(NEARBY_EMISSIVE).addScalar(pulseAmount * 0.5);
    const targetEmissive = new THREE.Color().lerpColors(baseColor, pulseColor, pulseAmount);

    for (const g of this.getGatherables()) {
      if (!g.isCollected && g !== this.hoveredResource && g !== this.selectedTree) {
        const inRange = g.canGather(g.gatherRange, this.mesh.position);
        const materials = this.originalMaterials.get(g);

        if (materials) {
          if (inRange) {
            for (const mat of materials) {
              mat.emissive.lerp(targetEmissive, NEARBY_LERP_SPEED * delta);
            }
          } else {
            for (const mat of materials) {
              mat.emissive.lerp(new THREE.Color(0x000000), NEARBY_LERP_SPEED * delta);
            }
          }
        }
      }
    }
  }

  update(delta: number): void {
    const direction = this.input.getMoveDirection();
    const moveX = direction.x;
    const moveZ = direction.z;

    if (moveX !== 0 || moveZ !== 0) {
      this.velocity.x += moveX * this.acceleration * delta;
      this.velocity.z += moveZ * this.acceleration * delta;
    }

    const speed = Math.sqrt(
      this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z
    );

    if (speed > this.maxSpeed) {
      const scale = this.maxSpeed / speed;
      this.velocity.x *= scale;
      this.velocity.z *= scale;
    }

    if (moveX === 0) {
      this.velocity.x -= Math.sign(this.velocity.x) * this.friction * delta;
      if (Math.abs(this.velocity.x) < 0.1) this.velocity.x = 0;
    }

    if (moveZ === 0) {
      this.velocity.z -= Math.sign(this.velocity.z) * this.friction * delta;
      if (Math.abs(this.velocity.z) < 0.1) this.velocity.z = 0;
    }

    this.mesh.position.x += this.velocity.x * delta;
    this.mesh.position.z += this.velocity.z * delta;

    // Bounds clamping
    const halfSize = this.terrainSize / 2;
    this.mesh.position.x = Math.max(-halfSize, Math.min(halfSize, this.mesh.position.x));
    this.mesh.position.z = Math.max(-halfSize, Math.min(halfSize, this.mesh.position.z));

    if (this.input.isResetPressed()) {
      this.mesh.position.copy(this.startPosition);
      this.velocity.set(0, 0, 0);
    }

    this.mesh.position.y = this.terrain.getHeightAt(this.mesh.position.x, this.mesh.position.z) + 1;

    // E key gathering - unified for all resource types using getGatherables()
    if (this.input.isDown('KeyE')) {
      let nearestResource: Gatherable | null = null;
      let nearestDistance = Infinity;

      for (const g of this.getGatherables()) {
        if (!g.isCollected && g.canGather(g.gatherRange, this.mesh.position)) {
          const dist = this.mesh.position.distanceTo(g.getWorldPosition());
          if (dist < nearestDistance) {
            nearestDistance = dist;
            nearestResource = g;
          }
        }
      }

      if (nearestResource) {
        this.gatherResource(nearestResource);
      }
    }

    // Update visual effects
    this.updateHoverDetection();
    this.updateSelectionHighlight(delta);
    this.updateHoverHighlight(delta);
    this.updateNearbyHints(delta);

    // L key - toggle nearest worker (edge-triggered)
    // Find nearest worker within range and toggle only that one
    if (this.input.isPressedJustNow('KeyL')) {
      const playerPos = this.mesh.position;
      let nearestWorker: Tribesman | null = null;
      let nearestDist = Infinity;

      // Check tribesman
      if (this.tribesman) {
        const workerPos = this.tribesman.getPosition();
        const dist = Math.hypot(playerPos.x - workerPos.x, playerPos.z - workerPos.z);
        if (dist < this.TOGGLE_RANGE && dist < nearestDist) {
          nearestWorker = this.tribesman;
          nearestDist = dist;
        }
      }

      // Check miner
      if (this.miner) {
        const workerPos = this.miner.getPosition();
        const dist = Math.hypot(playerPos.x - workerPos.x, playerPos.z - workerPos.z);
        if (dist < this.TOGGLE_RANGE && dist < nearestDist) {
          nearestWorker = this.miner;
          nearestDist = dist;
        }
      }

      // Toggle the nearest worker if one is in range
      if (nearestWorker) {
        nearestWorker.toggleJob();
      }
    }
  }

  getPosition(): THREE.Vector3 {
    return this.mesh.position;
  }

  /**
   * Unified gather function - single path for E-key and radial menu
   * Handles inventory, audio, popup, and despawn all in one place
   */
  private gatherResource(resource: Gatherable): void {
    // Check range first
    if (!resource.canGather(resource.gatherRange, this.mesh.position)) {
      return;
    }

    // Perform gather and get result
    const result = resource.gather();

    // Add to inventory based on resource type
    switch (result.resourceType) {
      case 'wood':
        inventory.addWood(result.amount);
        audio.playPlink();
        if (this.popupManager) {
          this.popupManager.showWoodGathered(result.position, this.camera);
        }
        break;
      case 'stone':
        inventory.addStone(result.amount);
        audio.playStoneGather();
        if (this.popupManager) {
          this.popupManager.showStoneGathered(result.position, this.camera);
        }
        break;
      default:
        // Generic handling for future resources
        inventory.addWood(result.amount); // Placeholder
        audio.playPlink();
        if (this.popupManager) {
          this.popupManager.showAtWorldPosition(result.position, this.camera, `+${result.amount} ${result.gatherIcon}`);
        }
    }

    // Despawn the resource
    resource.removeFromScene();

    // Hide radial menu if open
    this.radialMenu?.hide();

    // Clear selection
    this.selectedTree = null;
  }

  /**
   * Setup callbacks for radial menu actions
   */
  private setupRadialMenuCallbacks(): void {
    if (!this.radialMenu) return;

    // Single gather callback for all resource types
    this.radialMenu.setOnGather((resource: Gatherable) => {
      this.gatherResource(resource);
    });

    // Single inspect callback for all resource types
    this.radialMenu.setOnInspect((resource: Gatherable) => {
      if (this.popupManager) {
        this.popupManager.showAtWorldPosition(resource.getWorldPosition(), this.camera, resource.inspectText);
      }
    });
  }

  /**
   * Check if object is a child of parent (including nested children)
   */
  private isMeshChildOf(parent: THREE.Object3D, child: THREE.Object3D): boolean {
    let current: THREE.Object3D | null = child;
    while (current) {
      if (current === parent) {
        return true;
      }
      current = current.parent;
    }
    return false;
  }

  /**
   * Get currently selected tree
   */
  getSelectedTree(): TreeNode | null {
    return this.selectedTree;
  }

  /**
   * Destroy the player and clean up resources
   */
  destroy(): void {
    this.canvas.removeEventListener('mousemove', this.onCanvasMouseMove);
    this.radialMenu?.destroy();
  }
}

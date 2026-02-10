import * as THREE from 'three';
import { Input } from '../engine/input';
import { Terrain } from './terrain';
import { TreeNode, GATHER_RANGE } from './resources/tree';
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
  private popupManager?: PopupManager;
  private radialMenu?: RadialMenu;
  private camera: THREE.Camera;
  
  // Selection state
  private selectedTree: TreeNode | null = null;
  private raycaster: THREE.Raycaster = new THREE.Raycaster();
  private mouse: THREE.Vector2 = new THREE.Vector2();
  private canvas: HTMLCanvasElement;
  
  // Hover state
  private hoveredTree: TreeNode | null = null;
  
  // Visual state tracking for trees
  private treeOriginalScales: Map<TreeNode, THREE.Vector3> = new Map();
  private treeOriginalEmissives: Map<TreeNode, THREE.Color> = new Map();
  private treeFoliageMaterials: Map<TreeNode, THREE.MeshStandardMaterial[]> = new Map();

  constructor(scene: THREE.Scene, input: Input, groundY: number, terrain: Terrain, terrainSize: number = 50, trees: TreeNode[] = [], popupManager?: PopupManager, camera?: THREE.Camera, canvas?: HTMLCanvasElement) {
    this.input = input;
    this.terrain = terrain;
    this.terrainSize = terrainSize;
    this.trees = trees;
    this.popupManager = popupManager;
    this.camera = camera || new THREE.Camera();
    this.canvas = canvas || document.createElement('canvas');
    
    // Setup radial menu if canvas is provided
    if (this.canvas) {
      this.radialMenu = new RadialMenu(this.camera, this.canvas);
      this.setupRadialMenuCallbacks();
    }
    
    // Setup click/tap selection
    this.canvas.addEventListener('pointerdown', (event) => this.onPointerDown(event));
    
    // Setup hover detection
    this.canvas.addEventListener('mousemove', (event) => this.onMouseMove(event));
    
    // Setup ESC key to close radial menu
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        this.radialMenu?.hide();
      }
    });

    // Initialize tree visual state
    this.initializeTreeVisualState();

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
   * Initialize visual state tracking for all trees
   */
  private initializeTreeVisualState(): void {
    for (const tree of this.trees) {
      if (!tree.isCollected) {
        const mesh = tree.getMesh();
        // Store original scale
        this.treeOriginalScales.set(tree, mesh.scale.clone());
        
        // Find foliage materials (second child of the group is foliage)
        const foliageMaterials: THREE.MeshStandardMaterial[] = [];
        const foliage = mesh.children[1];
        if (foliage && foliage instanceof THREE.Mesh && foliage.material instanceof THREE.MeshStandardMaterial) {
          const originalEmissive = new THREE.Color(foliage.material.emissive);
          this.treeOriginalEmissives.set(tree, originalEmissive.clone());
          foliageMaterials.push(foliage.material);
        }
        this.treeFoliageMaterials.set(tree, foliageMaterials);
      }
    }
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
   * Update hover detection using raycaster
   */
  private updateHoverDetection(): void {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    
    const treeMeshes: THREE.Object3D[] = [];
    for (const tree of this.trees) {
      if (!tree.isCollected) {
        treeMeshes.push(tree.getMesh());
      }
    }
    
    const intersects = this.raycaster.intersectObjects(treeMeshes, true);
    
    if (intersects.length > 0) {
      const hoveredObject = intersects[0].object;
      
      for (const tree of this.trees) {
        if (!tree.isCollected && this.isMeshChildOf(tree.getMesh(), hoveredObject)) {
          // Only hover if tree is in range
          if (tree.canGather(GATHER_RANGE, this.mesh.position)) {
            this.hoveredTree = tree;
            return;
          }
        }
      }
    }
    
    this.hoveredTree = null;
  }

  /**
   * Update visual highlight for selected tree (gentle scale effect)
   */
  private updateSelectionHighlight(delta: number): void {
    const targetScale = this.selectedTree ? SELECTION_SCALE : 1.0;
    
    for (const tree of this.trees) {
      if (!tree.isCollected && !this.isTreeHoveredOrSelected(tree)) {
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
   * Update visual highlight for hovered tree (subtle emissive glow)
   */
  private updateHoverHighlight(delta: number): void {
    // Reset all hover effects first
    for (const tree of this.trees) {
      if (!tree.isCollected && tree !== this.hoveredTree && tree !== this.selectedTree) {
        const materials = this.treeFoliageMaterials.get(tree);
        const originalEmissive = this.treeOriginalEmissives.get(tree);
        
        if (materials && originalEmissive) {
          for (const mat of materials) {
            mat.emissive.lerp(originalEmissive, HOVER_LERP_SPEED * delta);
          }
        }
      }
    }
    
    // Apply hover effect
    if (this.hoveredTree && this.hoveredTree !== this.selectedTree) {
      const materials = this.treeFoliageMaterials.get(this.hoveredTree);
      
      if (materials) {
        const targetEmissive = new THREE.Color(HOVER_EMISSIVE);
        for (const mat of materials) {
          mat.emissive.lerp(targetEmissive, HOVER_LERP_SPEED * delta);
        }
      }
    }
  }

  /**
   * Update near-range hints for trees within GATHER_RANGE (subtle pulsing emissive)
   */
  private updateNearbyHints(delta: number): void {
    const time = Date.now() * 0.001;
    const pulseAmount = (Math.sin(time * 2) * 0.5 + 0.5) * 0.3; // Gentle pulse 0-0.3
    
    for (const tree of this.trees) {
      if (!tree.isCollected && !this.isTreeHoveredOrSelected(tree)) {
        const inRange = tree.canGather(GATHER_RANGE, this.mesh.position);
        const materials = this.treeFoliageMaterials.get(tree);
        const originalEmissive = this.treeOriginalEmissives.get(tree);
        
        if (materials && originalEmissive) {
          if (inRange) {
            // Subtle pulsing emissive for nearby trees
            const baseColor = new THREE.Color(NEARBY_EMISSIVE);
            const pulseColor = new THREE.Color(NEARBY_EMISSIVE).addScalar(pulseAmount * 0.5);
            const targetEmissive = new THREE.Color().lerpColors(baseColor, pulseColor, pulseAmount);
            
            for (const mat of materials) {
              mat.emissive.lerp(targetEmissive, NEARBY_LERP_SPEED * delta);
            }
          } else {
            // Reset to original emissive when out of range
            for (const mat of materials) {
              mat.emissive.lerp(originalEmissive, NEARBY_LERP_SPEED * delta);
            }
          }
        }
      }
    }
  }

  /**
   * Check if tree is currently hovered or selected (skips normal effects)
   */
  private isTreeHoveredOrSelected(tree: TreeNode): boolean {
    return tree === this.hoveredTree || tree === this.selectedTree;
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

    // Tree interaction - find nearby uncollected tree
    let nearbyTree: TreeNode | null = null;

    for (const tree of this.trees) {
      if (!tree.isCollected && tree.canGather(GATHER_RANGE, this.mesh.position)) {
        nearbyTree = tree;
        break;
      }
    }

    // E key gathering
    if (nearbyTree && this.input.isDown('KeyE')) {
      nearbyTree.gather();
      inventory.addWood(1);
      audio.playPlink();
      nearbyTree.removeFromScene();
      if (this.popupManager) {
        this.popupManager.showWoodGathered(nearbyTree.getWorldPosition(), this.camera);
      }
    }

    // Update visual effects
    this.updateHoverDetection();
    this.updateSelectionHighlight(delta);
    this.updateHoverHighlight(delta);
    this.updateNearbyHints(delta);
  }

  getPosition(): THREE.Vector3 {
    return this.mesh.position;
  }

  /**
   * Setup callbacks for radial menu actions
   */
  private setupRadialMenuCallbacks(): void {
    if (!this.radialMenu) return;
    
    this.radialMenu.setOnGather((tree: TreeNode) => {
      // Gather action - same logic as E key
      if (tree.canGather(GATHER_RANGE, this.mesh.position)) {
        tree.gather();
        inventory.addWood(1);
        audio.playPlink();
        tree.removeFromScene();
        
        if (this.popupManager) {
          this.popupManager.showWoodGathered(tree.getWorldPosition(), this.camera);
        }
        
        // Hide menu after gathering
        this.radialMenu?.hide();
        this.selectedTree = null;
      }
    });
    
    this.radialMenu.setOnInspect((tree: TreeNode) => {
      // Show simple info
      const info = 'Tree\nGives: Wood';
      if (this.popupManager) {
        const worldPos = tree.getWorldPosition();
        this.popupManager.showAtWorldPosition(worldPos, this.camera, info);
      }
    });
    
    this.radialMenu.setOnClose(() => {
      // Clear selection when menu is closed
      this.selectedTree = null;
    });
  }

  /**
   * Handle pointer down event for tree selection
   */
  private onPointerDown(event: PointerEvent): void {
    // Calculate mouse position in normalized device coordinates (-1 to +1)
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    // Update raycaster with camera and mouse position
    this.raycaster.setFromCamera(this.mouse, this.camera);

    // Collect all tree meshes for raycasting
    const treeMeshes: THREE.Object3D[] = [];
    for (const tree of this.trees) {
      if (!tree.isCollected) {
        treeMeshes.push(tree.getMesh());
      }
    }

    // Raycast against tree meshes
    const intersects = this.raycaster.intersectObjects(treeMeshes, true);
    
    if (intersects.length > 0) {
      // Find which TreeNode owns the clicked mesh
      const clickedObject = intersects[0].object;
      
      for (const tree of this.trees) {
        if (!tree.isCollected && this.isMeshChildOf(tree.getMesh(), clickedObject)) {
          // Check if player is within gather range
          if (tree.canGather(GATHER_RANGE, this.mesh.position)) {
            this.selectedTree = tree;
            // Show radial menu at selected tree
            this.radialMenu?.show(tree);
          }
          break;
        }
      }
    }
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
    this.canvas.removeEventListener('pointerdown', this.onPointerDown.bind(this));
    this.canvas.removeEventListener('mousemove', this.onMouseMove.bind(this));
    this.radialMenu?.destroy();
  }
}

import * as THREE from 'three';
import { Input } from '../engine/input';
import { Terrain } from './terrain';
import { TreeNode, GATHER_RANGE } from './resources/tree';
import { inventory } from './inventory';
import { audio } from '../audio/audio';
import { PopupManager } from '../ui/popup';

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
  private camera: THREE.Camera;
  
  // Selection state
  private selectedTree: TreeNode | null = null;
  private raycaster: THREE.Raycaster = new THREE.Raycaster();
  private mouse: THREE.Vector2 = new THREE.Vector2();
  private canvas: HTMLCanvasElement;

  constructor(scene: THREE.Scene, input: Input, groundY: number, terrain: Terrain, terrainSize: number = 50, trees: TreeNode[] = [], popupManager?: PopupManager, camera?: THREE.Camera, canvas?: HTMLCanvasElement) {
    this.input = input;
    this.terrain = terrain;
    this.terrainSize = terrainSize;
    this.trees = trees;
    this.popupManager = popupManager;
    this.camera = camera || new THREE.Camera();
    this.canvas = canvas || document.createElement('canvas');
    
    // Setup click/tap selection
    this.canvas.addEventListener('pointerdown', (event) => this.onPointerDown(event));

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
  }

  getPosition(): THREE.Vector3 {
    return this.mesh.position;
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
}

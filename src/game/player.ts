import * as THREE from 'three';
import { Input } from '../engine/input';
import { Terrain } from './terrain';
import { TreeNode } from './resources/tree';
import { StoneNode } from './resources/stone';
import { Gatherable } from './resources/gatherable';
import { Tribesman } from './entities/tribesman';
import { World } from './world';
import { Workbench, WorkbenchType, WORKBENCH_TYPES } from './entities/workbench';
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

// Build mode constants
const GHOST_OPACITY = 0.5;
const PLACEMENT_MIN_DISTANCE = 2.0;

export class Player {
  private mesh: THREE.Mesh;
  private velocity: THREE.Vector3 = new THREE.Vector3();
  private acceleration: number = 15;
  private maxSpeed: number = 8;
  private friction: number = 10;
  private input: Input;
  private terrain: Terrain;
  private world: World;
  private startPosition: THREE.Vector3;
  private terrainSize: number;
  private trees: TreeNode[];
  private stones: StoneNode[];
  private popupManager?: PopupManager;
  private radialMenu?: RadialMenu;
  private camera: THREE.Camera;

  // Selection state
  private selectedTree: TreeNode | null = null;
  private raycaster: THREE.Raycaster = new THREE.Raycaster();
  private mouse: THREE.Vector2 = new THREE.Vector2();
  private canvas: HTMLCanvasElement;

  // Generic hover state
  private hoveredResource: Gatherable | null = null;

  // Generic visual state tracking
  private originalMaterials: Map<Gatherable, THREE.MeshStandardMaterial[]> = new Map();
  private treeOriginalScales: Map<TreeNode, THREE.Vector3> = new Map();

  // Toggle range for L key
  private readonly TOGGLE_RANGE = 3.5;

  // Build mode state
  private buildMode: boolean = false;
  private selectedWorkbenchType: WorkbenchType | null = null;
  private ghostMesh: THREE.Mesh | null = null;
  private cursorPosition: { x: number, z: number, height: number } | null = null;

  // Stable DOM listener references
  private readonly onCanvasMouseMove = (event: MouseEvent): void => this.onMouseMove(event);
  private readonly onCanvasPointerDown = (event: PointerEvent): void => this.onPointerDown(event);
  private readonly onCanvasPointerMove = (event: PointerEvent): void => this.onPointerMove(event);

  constructor(scene: THREE.Scene, input: Input, groundY: number, terrain: Terrain, terrainSize: number = 50, trees: TreeNode[] = [], stones: StoneNode[] = [], popupManager?: PopupManager, camera?: THREE.Camera, canvas?: HTMLCanvasElement, world?: World) {
    this.input = input;
    this.terrain = terrain;
    this.terrainSize = terrainSize;
    this.trees = trees;
    this.stones = stones;
    this.popupManager = popupManager;
    this.camera = camera || new THREE.Camera();
    this.canvas = canvas || document.createElement('canvas');
    this.world = world || new World(scene);

    // Setup radial menu if canvas is provided
    if (this.canvas) {
      this.radialMenu = new RadialMenu(this.camera, this.canvas, {
        getGatherables: () => [...this.trees, ...this.stones],
        getPlayerPosition: () => this.mesh.position
      });
      this.setupRadialMenuCallbacks();
    }

    // Setup mouse listeners
    this.canvas.addEventListener('mousemove', this.onCanvasMouseMove);
    this.canvas.addEventListener('pointerdown', this.onCanvasPointerDown);
    this.canvas.addEventListener('pointermove', this.onCanvasPointerMove);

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

  private initializeVisualState(): void {
    for (const tree of this.trees) {
      if (!tree.isCollected) {
        const mesh = tree.getMesh();
        this.treeOriginalScales.set(tree, mesh.scale.clone());
        const materials = this.findMaterials(mesh);
        if (materials.length > 0) {
          this.originalMaterials.set(tree, materials);
        }
      }
    }

    for (const stone of this.stones) {
      if (!stone.isCollected) {
        const mesh = stone.getMesh();
        const materials = this.findMaterials(mesh);
        if (materials.length > 0) {
          this.originalMaterials.set(stone, materials);
        }
      }
    }
  }

  private findMaterials(mesh: THREE.Object3D): THREE.MeshStandardMaterial[] {
    const materials: THREE.MeshStandardMaterial[] = [];
    mesh.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        materials.push(child.material);
      }
    });
    return materials;
  }

  private onMouseMove(event: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private getGatherables(): Gatherable[] {
    return [...this.trees, ...this.stones];
  }

  private updateHoverDetection(): void {
    this.raycaster.setFromCamera(this.mouse, this.camera);

    const meshes: THREE.Object3D[] = [];
    for (const g of this.getGatherables()) {
      if (!g.isCollected) meshes.push(g.getMesh());
    }

    const intersects = this.raycaster.intersectObjects(meshes, true);
    this.hoveredResource = null;

    if (intersects.length > 0) {
      const hoveredObject = intersects[0].object;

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

  private updateSelectionHighlight(delta: number): void {
    const targetScale = this.selectedTree ? SELECTION_SCALE : 1.0;

    for (const tree of this.trees) {
      if (!tree.isCollected && tree !== this.hoveredResource && tree !== this.selectedTree) {
        const mesh = tree.getMesh();
        const originalScale = this.treeOriginalScales.get(tree);
        if (originalScale) {
          mesh.scale.lerp(originalScale.clone().multiplyScalar(targetScale), SELECTION_LERP_SPEED * delta);
        }
      }
    }
  }

  private updateHoverHighlight(delta: number): void {
    const targetEmissive = new THREE.Color(HOVER_EMISSIVE);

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

    if (this.hoveredResource && this.hoveredResource !== this.selectedTree) {
      const materials = this.originalMaterials.get(this.hoveredResource);
      if (materials) {
        for (const mat of materials) {
          mat.emissive.lerp(targetEmissive, HOVER_LERP_SPEED * delta);
        }
      }
    }
  }

  private updateNearbyHints(delta: number): void {
    const time = Date.now() * 0.001;
    const pulseAmount = (Math.sin(time * 2) * 0.5 + 0.5) * 0.3;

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

  // Build mode methods
  private enterBuildMode(): void {
    if (!this.camera) {
      console.warn('Build mode requires camera');
      return;
    }
    this.buildMode = true;
    this.selectedWorkbenchType = null;
    this.updateGhostMesh();
  }

  private exitBuildMode(): void {
    this.buildMode = false;
    this.selectedWorkbenchType = null;
    if (this.ghostMesh) {
      this.mesh.parent?.remove(this.ghostMesh);
      this.ghostMesh = null;
    }
    this.cursorPosition = null;
  }

  private updateGhostMesh(): void {
    if (this.ghostMesh) {
      this.mesh.parent?.remove(this.ghostMesh);
      this.ghostMesh = null;
    }

    if (!this.selectedWorkbenchType) return;

    const def = WORKBENCH_TYPES[this.selectedWorkbenchType];
    const ghostGeom = new THREE.BoxGeometry(1.5, 1, 1);
    const ghostMat = new THREE.MeshStandardMaterial({
      color: def.color,
      transparent: true,
      opacity: GHOST_OPACITY
    });
    this.ghostMesh = new THREE.Mesh(ghostGeom, ghostMat);
    this.mesh.parent?.add(this.ghostMesh);
  }

  private updateGhostPosition(): void {
    if (!this.buildMode || !this.ghostMesh) return;

    const halfSize = this.terrain.getHalfSize();
    const def = this.selectedWorkbenchType ? WORKBENCH_TYPES[this.selectedWorkbenchType] : null;

    // Raycast against terrain mesh
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObject(this.terrain.getMesh());

    let isValid = true;
    let x = 0, z = 0;

    if (intersects.length > 0) {
      const point = intersects[0].point;
      x = point.x;
      z = point.z;

      // Check bounds
      if (Math.abs(x) > halfSize || Math.abs(z) > halfSize) {
        isValid = false;
      }

      // Check player distance (2D XZ)
      const dx = this.mesh.position.x - x;
      const dz = this.mesh.position.z - z;
      if (Math.hypot(dx, dz) < PLACEMENT_MIN_DISTANCE) {
        isValid = false;
      }

      // Check affordability
      if (def && !inventory.canAfford(def.woodCost, def.stoneCost)) {
        isValid = false;
      }
    } else {
      isValid = false;
    }

    // Update ghost
    if (isValid) {
      const height = this.terrain.getHeightAt(x, z);
      this.ghostMesh.position.set(x, height + 0.5, z);
      this.ghostMesh.visible = true;
      this.cursorPosition = { x, z, height };
    } else {
      this.ghostMesh.visible = false;
      this.cursorPosition = null;
    }
  }

  private tryPlaceWorkbench(): void {
    if (!this.selectedWorkbenchType || !this.cursorPosition) return;

    const def = WORKBENCH_TYPES[this.selectedWorkbenchType];
    const halfSize = this.terrain.getHalfSize();

    const { x, z } = this.cursorPosition;

    // Final validation
    if (Math.abs(x) > halfSize || Math.abs(z) > halfSize) return;

    const dx = this.mesh.position.x - x;
    const dz = this.mesh.position.z - z;
    if (Math.hypot(dx, dz) < PLACEMENT_MIN_DISTANCE) return;

    if (!inventory.canAfford(def.woodCost, def.stoneCost)) return;

    // Spend and create
    inventory.spend(def.woodCost, def.stoneCost);
    const workbench = new Workbench(this.selectedWorkbenchType, x, z, this.terrain);
    this.world.addWorkbench(workbench);
  }

  private onPointerDown(event: PointerEvent): void {
    if (!this.buildMode) return;

    event.preventDefault();
    event.stopPropagation();

    if (event.button !== 0) return;

    this.tryPlaceWorkbench();
  }

  private onPointerMove(event: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.updateGhostPosition();
  }

  update(delta: number): void {
    const direction = this.input.getMoveDirection();
    const moveX = direction.x;
    const moveZ = direction.z;

    if (moveX !== 0 || moveZ !== 0) {
      this.velocity.x += moveX * this.acceleration * delta;
      this.velocity.z += moveZ * this.acceleration * delta;
    }

    const speed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);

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

    const halfSize = this.terrainSize / 2;
    this.mesh.position.x = Math.max(-halfSize, Math.min(halfSize, this.mesh.position.x));
    this.mesh.position.z = Math.max(-halfSize, Math.min(halfSize, this.mesh.position.z));

    if (this.input.isResetPressed()) {
      this.mesh.position.copy(this.startPosition);
      this.velocity.set(0, 0, 0);
    }

    this.mesh.position.y = this.terrain.getHeightAt(this.mesh.position.x, this.mesh.position.z) + 1;

    // Build mode keyboard input
    if (this.input.isPressedJustNow('KeyB')) {
      if (this.buildMode) {
        this.exitBuildMode();
      } else {
        this.enterBuildMode();
      }
    }

    if (this.buildMode) {
      if (this.input.isPressedJustNow('Digit1')) {
        this.selectedWorkbenchType = 'lumber';
        this.updateGhostMesh();
      }

      if (this.input.isPressedJustNow('Digit2')) {
        this.selectedWorkbenchType = 'mining';
        this.updateGhostMesh();
      }

      if (this.input.isPressedJustNow('Escape')) {
        this.exitBuildMode();
      }

      // Only update ghost in build mode
      this.updateGhostPosition();
    } else {
      // Normal gather interactions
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
    }

    // L key - toggle nearest worker
    if (this.input.isPressedJustNow('KeyL')) {
      const playerPos = this.mesh.position;
      let nearestWorker: Tribesman | null = null;
      let nearestDist = Infinity;

      if (this.world.getTribesman()) {
        const workerPos = this.world.getTribesman().getPosition();
        const dist = Math.hypot(playerPos.x - workerPos.x, playerPos.z - workerPos.z);
        if (dist < this.TOGGLE_RANGE && dist < nearestDist) {
          nearestWorker = this.world.getTribesman();
          nearestDist = dist;
        }
      }

      if (this.world.getMiner()) {
        const workerPos = this.world.getMiner().getPosition();
        const dist = Math.hypot(playerPos.x - workerPos.x, playerPos.z - workerPos.z);
        if (dist < this.TOGGLE_RANGE && dist < nearestDist) {
          nearestWorker = this.world.getMiner();
          nearestDist = dist;
        }
      }

      if (nearestWorker) {
        nearestWorker.toggleJob();
      }
    }
  }

  getPosition(): THREE.Vector3 {
    return this.mesh.position;
  }

  private gatherResource(resource: Gatherable): void {
    if (!resource.canGather(resource.gatherRange, this.mesh.position)) {
      return;
    }

    const result = resource.gather();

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
        inventory.addWood(result.amount);
        audio.playPlink();
        if (this.popupManager) {
          this.popupManager.showAtWorldPosition(result.position, this.camera, `+${result.amount} ${result.gatherIcon}`);
        }
    }

    resource.removeFromScene();
    this.radialMenu?.hide();
    this.selectedTree = null;
  }

  private setupRadialMenuCallbacks(): void {
    if (!this.radialMenu) return;

    this.radialMenu.setOnGather((resource: Gatherable) => {
      this.gatherResource(resource);
    });

    this.radialMenu.setOnInspect((resource: Gatherable) => {
      if (this.popupManager) {
        this.popupManager.showAtWorldPosition(resource.getWorldPosition(), this.camera, resource.inspectText);
      }
    });
  }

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

  getSelectedTree(): TreeNode | null {
    return this.selectedTree;
  }

  destroy(): void {
    this.canvas.removeEventListener('mousemove', this.onCanvasMouseMove);
    this.canvas.removeEventListener('pointerdown', this.onCanvasPointerDown);
    this.canvas.removeEventListener('pointermove', this.onCanvasPointerMove);
    this.radialMenu?.destroy();
  }
}

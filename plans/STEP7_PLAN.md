# STEP 7: Craft + Place Two Workbenches - FINAL Architectural Design

## A) Minimal Architecture Summary

Add build mode for crafting and placing two workbench types. Build mode is keyboard-driven (B toggle, 1/2 select, ESC/B cancel) and uses cursor-based raycasting against the Terrain mesh. Ghost preview follows cursor with validity feedback. Build mode consumes pointer events to prevent radial menu/selection.

## B) Data Model

### WorkbenchType Enum and Definitions
```typescript
// In src/game/entities/workbench.ts
export type WorkbenchType = 'lumber' | 'mining';

export interface WorkbenchDefinition {
  type: WorkbenchType;
  name: string;
  woodCost: number;
  stoneCost: number;
  color: number; // For ghost mesh
}

export const WORKBENCH_TYPES: Record<WorkbenchType, WorkbenchDefinition> = {
  lumber: {
    type: 'lumber',
    name: 'Lumber Workbench',
    woodCost: 5,
    stoneCost: 2,
    color: 0x8B4513 // Brown
  },
  mining: {
    type: 'mining',
    name: 'Mining Workbench',
    woodCost: 2,
    stoneCost: 5,
    color: 0x696969 // Gray
  }
};
```

### Workbench Entity
```typescript
// In src/game/entities/workbench.ts
export class Workbench {
  private mesh: THREE.Group;
  private type: WorkbenchType;
  private position: { x: number, z: number };

  constructor(type: WorkbenchType, x: number, z: number, terrain: Terrain) {
    this.type = type;
    this.position = { x, z };
    this.mesh = this.createWorkbenchMesh(type, x, z, terrain);
  }

  private createWorkbenchMesh(type: WorkbenchType, x: number, z: number, terrain: Terrain): THREE.Group {
    const group = new THREE.Group();
    const height = terrain.getHeightAt(x, z);
    const def = WORKBENCH_TYPES[type];
    
    // Simple workbench: flat top with legs
    const topGeom = new THREE.BoxGeometry(1.5, 0.2, 1);
    const topMat = new THREE.MeshStandardMaterial({ color: def.color });
    const top = new THREE.Mesh(topGeom, topMat);
    top.position.y = 0.8;
    top.castShadow = true;
    group.add(top);

    // Legs
    const legGeom = new THREE.BoxGeometry(0.15, 0.8, 0.15);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x5c4033 });
    const legPositions = [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]];
    for (const [lx, lz] of legPositions) {
      const leg = new THREE.Mesh(legGeom, legMat);
      leg.position.set(lx, 0.4, lz);
      leg.castShadow = true;
      group.add(leg);
    }

    group.position.set(x, height, z);
    return group;
  }

  getMesh(): THREE.Group { return this.mesh; }
  getType(): WorkbenchType { return this.type; }
  getPosition(): { x: number, z: number } { return this.position; }
}
```

## C) File List (Minimal)

| File | Change | Responsibility |
|------|--------|----------------|
| [`src/game/entities/workbench.ts`](src/game/entities/workbench.ts) | **NEW** | Workbench entity class, type definitions, mesh creation |
| [`src/game/terrain.ts`](src/game/terrain.ts) | Modify | Add `getHalfSize()` method for bounds (existing `getMesh()` already exists) |
| [`src/game/inventory.ts`](src/game/inventory.ts) | Modify | Add `canAfford()` and `spend()` methods |
| [`src/game/world.ts`](src/game/world.ts) | Modify | Add `workbenches: Workbench[]`, `addWorkbench()` |
| [`src/game/player.ts`](src/game/player.ts) | Modify | Build mode state, ghost mesh, raycaster, pointer events, placement logic |
| [`src/main.ts`](src/main.ts) | Modify | Set initial resources (10 wood + 10 stone) |

## D) Input + Pointer Event Specification

### Keyboard Input (Edge-Trigger)
```typescript
// In Player.update() - Build Mode keyboard handling
if (this.input.isPressedJustNow('KeyB')) {
  if (this.buildMode) {
    this.exitBuildMode();
  } else {
    this.enterBuildMode();
  }
}

if (this.buildMode && this.input.isPressedJustNow('Digit1')) {
  this.selectedWorkbenchType = 'lumber';
  this.updateGhostMesh();
}

if (this.buildMode && this.input.isPressedJustNow('Digit2')) {
  this.selectedWorkbenchType = 'mining';
  this.updateGhostMesh();
}

if (this.buildMode && this.input.isPressedJustNow('Escape')) {
  this.exitBuildMode();
}
```

### Pointer Events (Canvas)
```typescript
// In Player constructor - stable DOM listener references
private readonly onCanvasPointerDown = (event: PointerEvent): void => this.onPointerDown(event);
private readonly onCanvasPointerMove = (event: PointerEvent): void => this.onPointerMove(event);

this.canvas.addEventListener('pointerdown', this.onCanvasPointerDown);
this.canvas.addEventListener('pointermove', this.onCanvasPointerMove);

// Pointer down - CONSUME event to prevent radial/selection
private onPointerDown(event: PointerEvent): void {
  if (!this.buildMode) return;
  
  event.preventDefault();
  event.stopPropagation();
  
  if (event.button !== 0) return; // Only left click
  
  this.tryPlaceWorkbench();
}

// Pointer move - update cursor position
private onPointerMove(event: PointerEvent): void {
  const rect = this.canvas.getBoundingClientRect();
  this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  
  this.updateGhostPosition();
}

// In destroy():
this.canvas.removeEventListener('pointerdown', this.onCanvasPointerDown);
this.canvas.removeEventListener('pointermove', this.onCanvasPointerMove);
```

## E) Placement Math (Raycast + Validation)

### Ghost Update with Validity Feedback
```typescript
private updateGhostPosition(): void {
  if (!this.buildMode || !this.ghostMesh) return;

  const terrain = this.world.getTerrain();
  const halfSize = terrain.getHalfSize();
  const def = this.selectedWorkbenchType ? WORKBENCH_TYPES[this.selectedWorkbenchType] : null;
  
  // Raycast against actual terrain mesh
  this.raycaster.setFromCamera(this.mouse, this.camera);
  const intersects = this.raycaster.intersectObject(terrain.getMesh());
  
  let isValid = true;
  let x = 0, z = 0;
  
  if (intersects.length > 0) {
    const point = intersects[0].point;
    x = point.x;
    z = point.z;
    
    // Clamp to bounds
    if (Math.abs(x) > halfSize || Math.abs(z) > halfSize) {
      isValid = false;
    }
    
    // Check player distance (2D XZ)
    const dx = this.mesh.position.x - x;
    const dz = this.mesh.position.z - z;
    if (Math.hypot(dx, dz) < this.PLACEMENT_MIN_DISTANCE) {
      isValid = false;
    }
    
    // Check affordability
    if (def && !inventory.canAfford(def.woodCost, def.stoneCost)) {
      isValid = false;
    }
  } else {
    isValid = false;
  }
  
  // Update ghost position and visibility
  if (isValid) {
    const height = terrain.getHeightAt(x, z);
    this.ghostMesh.position.set(x, height + 0.5, z);
    this.ghostMesh.visible = true;
    this.ghostMesh.material.opacity = this.GHOST_OPACITY;
    this.cursorPosition = { x, z, height };
  } else {
    this.ghostMesh.visible = false;
    this.cursorPosition = null;
  }
}
```

### Try Place Workbench
```typescript
private tryPlaceWorkbench(): void {
  if (!this.selectedWorkbenchType || !this.cursorPosition) return;
  
  const def = WORKBENCH_TYPES[this.selectedWorkbenchType];
  const terrain = this.world.getTerrain();
  const halfSize = terrain.getHalfSize();
  
  const { x, z } = this.cursorPosition;
  
  // Final validation (redundant but safe)
  if (Math.abs(x) > halfSize || Math.abs(z) > halfSize) return;
  
  const dx = this.mesh.position.x - x;
  const dz = this.mesh.position.z - z;
  if (Math.hypot(dx, dz) < this.PLACEMENT_MIN_DISTANCE) return;
  
  if (!inventory.canAfford(def.woodCost, def.stoneCost)) return;
  
  // Spend and create
  inventory.spend(def.woodCost, def.stoneCost);
  const height = terrain.getHeightAt(x, z);
  const workbench = new Workbench(this.selectedWorkbenchType, x, z, terrain);
  this.world.addWorkbench(workbench);
}
```

### Build Mode Entry/Exit
```typescript
private enterBuildMode(): void {
  this.buildMode = true;
  this.selectedWorkbenchType = null;
  this.updateGhostMesh();
}

private exitBuildMode(): void {
  this.buildMode = false;
  this.selectedWorkbenchType = null;
  if (this.ghostMesh) {
    this.scene.remove(this.ghostMesh);
    this.ghostMesh = null;
  }
}
```

### Gather Interactions Disabled in Build Mode
```typescript
// In Player.update() - disable gather when in build mode
update(delta: number): void {
  // ... movement code ...
  
  if (this.buildMode) {
    // Only update ghost; disable all gather interactions
    this.updateGhostPosition();
  } else {
    // Normal gather interactions
    if (this.input.isDown('KeyE')) {
      // ... gather logic ...
    }
    this.updateHoverDetection();
    // ... visual effects ...
  }
  
  // ... rest of update ...
}
```

## F) Inventory Changes

### Inventory Helpers
```typescript
// In src/game/inventory.ts
canAfford(wood: number, stone: number): boolean {
  return this.state.wood >= wood && this.state.stone >= stone;
}

spend(wood: number, stone: number): boolean {
  if (!this.canAfford(wood, stone)) return false;
  this.state.wood -= wood;
  this.state.stone -= stone;
  this.notifyListeners();
  return true;
}
```

### Initial Resources
```typescript
// In src/main.ts - after inventory creation
inventory.addWood(10);
inventory.addStone(10);
```

## G) Manual Test Checklist

1. [ ] Game loads without TypeScript errors
2. [ ] Player starts with 10 wood + 10 stone (HUD shows correct)
3. [ ] Press B → Build Mode active (ghost appears)
4. [ ] Press 1 → Lumber Workbench selected (ghost color brown)
5. [ ] Press 2 → Mining Workbench selected (ghost color gray)
6. [ ] Mouse move → ghost follows cursor on terrain surface
7. [ ] Ghost hidden when cursor outside terrain bounds
8. [ ] Ghost hidden when cursor too close to player
9. [ ] Ghost hidden when not enough resources
10. [ ] ESC or B → Build Mode exits, ghost disappears
11. [ ] Left click with valid ghost → workbench placed, resources deducted
12. [ ] Left click with invalid ghost → no placement
13. [ ] Workbench placed at correct terrain height
14. [ ] Placed workbenches visible in scene
15. [ ] Multiple workbenches can be placed
16. [ ] HUD shows remaining resources after placement
17. [ ] In build mode, E-key gathering is disabled
18. [ ] In build mode, radial menu does not open on click
19. [ ] In build mode, tree/stone selection does not trigger

## H) Non-Goals (Explicit)

- **No crafting panel UI** - All via keyboard shortcuts
- **No recipes list UI** - Only 2 types, known by player
- **No villager assignment** - That is STEP 8
- **No save/load** - Session persistence only
- **No pathfinding grid** - Direct movement only
- **No workbench destruction** - Only placement
- **No workbench interaction** - Only placement for now
- **No build mode HUD panel** - Ghost is sufficient
- **No cancellation confirmation** - Instant cancel
- **No resource refund** - Spending is permanent
- **No overlap detection** - Can place anywhere valid

## I) Suggested Commit Message

```
feat: STEP 7 - Add craft + place for two workbenches

- Add Workbench entity with Lumber (5 wood, 2 stone) and Mining (2 wood, 5 stone) types
- Build mode toggled by B, workbench selected by 1/2 keys
- Cursor-based raycasting against Terrain mesh for ghost preview
- Left click places if affordable, within bounds, and not too close to player
- Initial player resources: 10 wood + 10 stone
- Build mode consumes pointer events to prevent radial/selection
```

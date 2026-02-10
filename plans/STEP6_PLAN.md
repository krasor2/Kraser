# STEP 6: Miner Job - Architectural Design (FINAL)

## A) Controls Specification (Updated)

### L-Key Toggle Behavior
```
When L is pressed (edge-trigger):
  1. Get all workers (tribesman + miner) via world.getWorkers()
  2. Find nearest worker within RANGE = 3.5 units using 2D XZ distance
  3. If exactly one worker is nearest and within range:
     - Toggle ONLY that worker's jobActive state
  4. If multiple workers within range:
     - Toggle the nearest one (deterministic)
```

### Distance Calculation (2D XZ for consistency)
```typescript
// In Player.update()
const workers = world.getWorkers();
let nearestWorker: Tribesman | null = null;
let nearestDist = Infinity;

for (const worker of workers) {
  const workerPos = worker.getPosition();
  const dx = playerPos.x - workerPos.x;
  const dz = playerPos.z - workerPos.z;
  const dist = Math.hypot(dx, dz);  // 2D XZ distance

  if (dist < RANGE && dist < nearestDist) {
    nearestWorker = worker;
    nearestDist = dist;
  }
}

if (Input.isPressedJustNow('KeyL') && nearestWorker) {
  nearestWorker.toggleJob();
}
```

---

## B) Data Model Types (Type-Safe)

### ResourceType Enum (in gatherable.ts)
```typescript
// In src/game/resources/gatherable.ts
export type ResourceType = 'wood' | 'stone';
```

### Tribesman Class (in tribesman.ts)
```typescript
import { ResourceType } from '../resources/gatherable';

export type TribesmanState = 'Idle' | 'GoToTarget' | 'Gather' | 'GoToStockpile' | 'Deposit';

export class Tribesman {
  readonly targetResourceType: ResourceType;

  constructor(
    getGatherables: () => Gatherable[],
    stockpile: Stockpile,
    terrain: Terrain,
    position: { x: number, z: number },  // Fixed: comma not semicolon
    targetResourceType: ResourceType  // Type-safe
  ) {
    this.targetResourceType = targetResourceType;
    // ... rest unchanged
  }

  getJobName(): string {
    return this.targetResourceType === 'wood' ? 'Lumberjack' : 'Miner';
  }
}
```

### Filter Logic
```typescript
// In findNearestGatherable()
if (g.resourceType === this.targetResourceType && !g.isCollected) {
  // Consider this gatherable
}
```

---

## C) Files That Change + Responsibilities

| File | Change | Responsibility |
|------|--------|----------------|
| [`src/game/resources/gatherable.ts`](src/game/resources/gatherable.ts) | Export `ResourceType = 'wood' \| 'stone'` | Type definition |
| [`src/game/entities/tribesman.ts`](src/game/entities/tribesman.ts) | Add `targetResourceType: ResourceType` param, `getJobName()`, update mesh color | Worker behavior |
| [`src/game/world.ts`](src/game/world.ts) | Add `miner: Tribesman`, create Miner with `'stone'`, add `getWorkers()`, `getMiner()` | NPC instantiation |
| [`src/ui/hud.ts`](src/ui/hud.ts) | Iterate workers array for status, add stockpile stone display | UI display |
| [`src/game/player.ts`](src/game/player.ts) | Handle L-key press, find nearest worker within range, toggle | Control input |

### Miner Mesh (Color Difference Only)
```typescript
// In createTribesmanMesh(), change hat color based on jobType
const hatMaterial = new THREE.MeshStandardMaterial({
  color: targetResourceType === 'wood' ? 0x8B4513 : 0x4A4A4A,  // Brown or Gray
  roughness: 0.9
});
```

---

## D) Manual Test Checklist (10-14 bullets)

1. [ ] Game loads without TypeScript errors
2. [ ] Two NPCs visible near stockpile (Lumberjack x=5, Miner x=-5)
3. [ ] HUD shows "Lumberjack: OFF" and "Miner: OFF"
4. [ ] Walk near Lumberjack, press L → Lumberjack ON, Miner unchanged
5. [ ] Walk near Miner, press L → Miner ON, Lumberjack unchanged
6. [ ] Walk between both, press L → Nearest worker toggles (deterministic)
7. [ ] Lumberjack ON → moves to trees, gathers wood, deposits to stockpile
8. [ ] Miner ON → moves to stones, gathers stone, deposits to stockpile
9. [ ] HUD shows stockpile wood count and stone count
10. [ ] Both workers deposit to same stockpile
11. [ ] Toggle OFF → worker stops immediately
12. [ ] Trees/stones depleted → respective worker Idle stays Idle
13. [ ] Player collects resource NPC targeting → NPC finds new target
14. [ ] All resources count correctly in HUD

---

## E) Non-Goals (Explicit)

- **No axe/pickaxe visuals** - Only color difference (brown vs gray hat)
- **No job switching UI** - Each NPC has fixed resource type
- **No new UI panels** - Only text updates in existing HUD
- **No pathfinding grid** - Direct movement only
- **No additional resource types** - Only stone (already exists)
- **No resource capacity changes** - Same 3-item capacity
- **No worker wrapper methods** - Use generic `stockpile.get('stone')`
- **No separate distance checking per NPC** - Centralized in Player.update()
- **No multi-resource carry** - Each worker carries only its target type
- **No player mining** - Player cannot gather stone from stones
- **No stone processing** - Stone deposits directly to stockpile

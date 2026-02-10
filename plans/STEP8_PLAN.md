# STEP 8: Workbench Interaction - Assign/Unassign Workers

## Overview
Implement workbench interaction system allowing players to assign/unassign workers (Lumberjack ↔ Lumber Bench, Miner ↔ Mining Bench) using the E key.

## Architecture Diagram

```mermaid
flowchart TD
    A[Player presses E] --> B{Build Mode active?}
    B -->|Yes| C[Ignore - build mode takes priority]
    B -->|No| D{Near valid workbench?}
    D -->|No| E[Gather resource or do nothing]
    D -->|Yes| F{Workbench has worker assigned?}
    F -->|Yes| G[Unassign worker<br/>toggle jobActive = false]
    F -->|No| H[Find correct worker for bench type]
    H --> I{Worker available?}
    I -->|Yes| J[Assign worker to bench<br/>toggle jobActive = true]
    I -->|No| K[Show feedback - no worker available]
    
    L[Workbench] --> M[assignedWorker: Tribesman | null]
    L --> N[assign worker: boolean]
    L --> O[unassign: Tribesman | null]
    L --> P[isAssigned: boolean]
    
    Q[Tribesman] --> R[jobActive: boolean]
    R --> S[Idle ↔ Working FSM]
```

## Data Model

### Workbench Assignment State
- `assignedWorker: Tribesman | null` - Worker currently assigned to this bench
- **1:1 relationship**: Each bench can have max 1 worker, each worker max 1 bench
- **Type matching**: Lumber Bench ↔ Lumberjack (wood worker), Mining Bench ↔ Miner (stone worker)

### Worker Control Flow
- Workbench assignment controls `worker.jobActive`
- Assign → `worker.toggleJob()` → `jobActive = true` → worker starts FSM
- Unassign → `worker.toggleJob()` → `jobActive = false` → worker goes Idle

## Implementation Steps

### 1. Extend Workbench Class (`src/game/entities/workbench.ts`)

```typescript
// Add imports
import { Tribesman } from './tribesman';

// Add to class
private assignedWorker: Tribesman | null = null;

// Add methods
assign(worker: Tribesman): boolean {
  // Return true if assignment successful
  // Validate: worker type matches bench type
  // Validate: worker not already assigned elsewhere
  // Validate: bench not already assigned
}

unassign(): Tribesman | null {
  // Return previous worker if was assigned
  // Set assignedWorker to null
}

isAssigned(): boolean {
  return this.assignedWorker !== null;
}

getAssignedWorker(): Tribesman | null {
  return this.assignedWorker;
}

getType(): WorkbenchType { /* already exists */ }
```

### 2. Extend World Class (`src/game/world.ts`)

```typescript
// Add helper methods
getLumberjack(): Tribesman {
  return this.tribesman; // Alias for clarity
}

getWorkerForBenchType(type: WorkbenchType): Tribesman | null {
  if (type === 'lumber') return this.tribesman;
  if (type === 'mining') return this.miner;
  return null;
}
```

### 3. Extend Tribesman Class (`src/game/entities/tribesman.ts`)

- No changes needed - existing `toggleJob()` and `isJobActive()` work correctly
- Worker state is controlled by workbench assignment

### 4. Update Player Class (`src/game/player.ts`)

```typescript
// Add constants
private readonly WORKBENCH_INTERACT_RANGE = 3.5;

// Add state
private hoveredWorkbench: Workbench | null = null;

// Modify update loop
update(delta: number): void {
  // ... existing code ...

  // Build mode check - E does nothing in build mode
  if (this.buildMode) {
    this.updateGhostPosition();
  } else {
    // Normal mode - E interacts with workbench OR gathers
    if (this.input.isPressedJustNow('KeyE')) {
      this.handleInteraction();
    }
    // ... existing hover/gather code ...
  }
}

private handleInteraction(): void {
  // 1. Check for nearby workbench (within range)
  const nearbyBench = this.findNearestWorkbenchInRange();
  
  if (nearbyBench) {
    // Toggle assignment
    if (nearbyBench.isAssigned()) {
      // Unassign
      const worker = nearbyBench.unassign();
      if (worker) worker.toggleJob();
    } else {
      // Assign - find correct worker
      const worker = this.world.getWorkerForBenchType(nearbyBench.getType());
      if (worker) {
        nearbyBench.assign(worker);
        worker.toggleJob();
      }
    }
    return;
  }
  
  // 2. No workbench - fall through to existing gather behavior
  this.gatherNearestResource();
}

private findNearestWorkbenchInRange(): Workbench | null {
  const benches = this.world.getWorkbenches();
  let nearest: Workbench | null = null;
  let nearestDist = Infinity;
  
  for (const bench of benches) {
    const pos = bench.getPosition();
    const dist = Math.hypot(
      this.mesh.position.x - pos.x,
      this.mesh.position.z - pos.z
    );
    
    if (dist < this.WORKBENCH_INTERACT_RANGE && dist < nearestDist) {
      nearest = bench;
      nearestDist = dist;
    }
  }
  
  return nearest;
}
```

### 5. Update HUD (`src/ui/hud.ts`)

```typescript
// Add workbench status display
private workbenchStatusElement: HTMLElement;

private createHUDElement(): HTMLElement {
  // ... existing code ...
  hud.innerHTML += `
    <div id="workbench-status" class="workbench-status"></div>
  `;
  this.workbenchStatusElement = hud.querySelector('#workbench-status');
}

update(): void {
  // ... existing code ...
  
  // Update workbench assignment status
  if (this.world) {
    const benches = this.world.getWorkbenches();
    if (benches.length > 0) {
      const lumberBench = benches.find(b => b.getType() === 'lumber');
      const miningBench = benches.find(b => b.getType() === 'mining');
      
      const lumberStatus = lumberBench 
        ? lumberBench.isAssigned() ? 'Assigned' : 'Empty'
        : 'None';
      const miningStatus = miningBench 
        ? miningBench.isAssigned() ? 'Assigned' : 'Empty'
        : 'None';
      
      this.workbenchStatusElement.textContent = 
        `Lumber Bench: ${lumberStatus} | Mining Bench: ${miningStatus}`;
    }
  }
}
```

### 6. Add Visual Feedback (Optional but Recommended)

```typescript
// In Player update loop - highlight workbench when in range
private updateWorkbenchHighlights(delta: number): void {
  const nearbyBench = this.findNearestWorkbenchInRange();
  const benches = this.world.getWorkbenches();
  
  for (const bench of benches) {
    const materials = this.getWorkbenchMaterials(bench);
    
    if (bench === nearbyBench) {
      // Green pulse when in range and interactable
      const pulse = Math.sin(Date.now() * 0.003) * 0.2 + 0.3;
      for (const mat of materials) {
        mat.emissive.setHex(0x004400);
        mat.emissiveIntensity = pulse;
      }
    } else if (bench.isAssigned()) {
      // Subtle glow for assigned benches
      for (const mat of materials) {
        mat.emissive.setHex(0x002200);
        mat.emissiveIntensity = 0.3;
      }
    } else {
      // Reset
      for (const mat of materials) {
        mat.emissive.setHex(0x000000);
      }
    }
  }
}
```

## Key Design Decisions

### 1. E Key Interaction Priority
- **Build Mode**: E key does nothing (build mode has its own controls)
- **Normal Mode**: E key first checks workbench, then falls through to gather
- This ensures no conflict with existing resource gathering

### 2. Assignment Logic
- **Assign**: Find correct worker type, call `bench.assign(worker)` → `worker.toggleJob()`
- **Unassign**: Call `bench.unassign()` → `worker.toggleJob()`
- **Idempotent**: Calling assign on already-assigned bench is no-op; same for unassign

### 3. HUD Updates
- Workbench status updated each frame in `update()`
- Shows "Assigned" or "Empty" for each bench type
- Only visible when at least one bench exists

### 4. No Regression Guarantees
- Build mode takes absolute priority - E never triggers gather/assign while building
- Radial menu unchanged (drag interactions remain the same)
- L key toggle still works (but redundant if using workbenches)

## Files to Modify

| File | Changes |
|------|---------|
| `src/game/entities/workbench.ts` | Add assignment state and API |
| `src/game/world.ts` | Add worker-for-bench helper |
| `src/game/player.ts` | Add E key workbench interaction |
| `src/ui/hud.ts` | Add workbench status display |

## Test Checklist

- [ ] Place Lumber Bench → walk to it → HUD shows "Empty"
- [ ] Press E near Lumber Bench → worker starts gathering
- [ ] Press E again → worker stops (goes Idle)
- [ ] Place Mining Bench → same behavior for Miner
- [ ] Build Mode (B) → E key does nothing
- [ ] Workbench out of range → E key doesn't interact
- [ ] Radial menu still works (no regression)
- [ ] Resource gathering still works (no regression)
- [ ] npm run build passes

## Suggested Commit Message

```
feat: STEP 8 - assign workers via workbenches

- Add Workbench.assign/unassign/isAssigned API
- Add World.getWorkerForBenchType helper
- Add E key interaction for workbench assignment/unassignment
- Add HUD workbench status display
- Build mode disabled for E key interactions
```

## Interaction Range

- **Workbench interact range**: 3.5 units (same as L key toggle range)
- **Design rationale**: Consistent interaction feel, matches existing worker toggle

# Kraser - Cozy Tribe Game - Implemented Steps Documentation

## Project Overview
A cozy tribe-building game built with Three.js, TypeScript, and Vite. The game features resource gathering, NPC workers, and building mechanics.

---

## STEP 0-3: Foundation (Completed)

### Technology Stack
- **Three.js** - 3D rendering engine
- **TypeScript** - Type-safe JavaScript
- **Vite** - Fast build tool and dev server
- **ES Modules** - Modern JavaScript module system

### Core Features Implemented

#### 1. Engine Core
- [`src/engine/input.ts`](src/engine/input.ts) - Keyboard/mouse input system with edge detection (`isPressedJustNow()`, `endFrame()`)
- [`src/engine/renderer.ts`](src/engine/renderer.ts) - Three.js renderer with shadows, ambient/directional lighting
- [`src/engine/loop.ts`](src/engine/loop.ts) - Game loop with delta time calculation
- [`src/engine/time.ts`](src/engine/time.ts) - Time tracking (delta, FPS)

#### 2. Procedural Terrain
- [`src/game/terrain.ts`](src/game/terrain.ts) - Seeded noise-based terrain generation
- Configurable amplitude, frequency, size, and resolution
- Terrain height calculation using sine-wave noise function

#### 3. Player Character
- [`src/game/player.ts`](src/game/player.ts) - Player with WASD/arrow movement
- Velocity-based physics with acceleration and friction
- Terrain following (player stays on ground)
- Boundary clamping to terrain edges
- R key to reset position

#### 4. Resource: Trees (Wood)
- [`src/game/resources/tree.ts`](src/game/resources/tree.ts) - TreeNode class with cylinder trunk + cone foliage
- Seeded random placement (20 trees)
- Visual variation (height, radius)
- Shadow casting/receiving

#### 5. Resource: Stones (Rock)
- [`src/game/resources/stone.ts`](src/game/resources/stone.ts) - StoneNode class with icosahedron rocks
- Seeded random placement (15 stones)
- Irregular scale variation

#### 6. Gatherable Interface
- [`src/game/resources/gatherable.ts`](src/game/resources/gatherable.ts) - Gatherable interface for all resources
- Common interface: `canGather()`, `gather()`, `isCollected`, `getWorldPosition()`
- Resource types: 'wood', 'stone'

#### 7. Audio System
- [`src/audio/audio.ts`](src/audio/audio.ts) - Web Audio API-based sound effects
- `playPlink()` - Pleasant high-pitched tone for wood gathering
- `playStoneGather()` - Lower square wave for stone
- `playMenuOpen()` - Soft sound for radial menu
- `playTick()` - Click sound for UI

#### 8. HUD (Heads-Up Display)
- [`src/ui/hud.ts`](src/ui/hud.ts) - Resource counter display (wood 🪵, stone 🪨)
- Real-time updates via inventory subscription

#### 9. Popup System
- [`src/ui/popup.ts`](src/ui/popup.ts) - Floating text feedback at world positions
- Projects 3D coordinates to 2D screen space
- Animation: fade out and float upward

#### 10. Radial Menu (Drag-to-Select)
- [`src/ui/radialMenu.ts`](src/ui/radialMenu.ts) - Marking menu for gatherable interactions
- **Drag Up** - Gather action
- **Drag Down** - Inspect action
- **Drag Right** - Cancel
- 12px deadzone before menu appears
- Pointer capture for robust tracking

---

## STEP 4: Second Resource - Stone (Completed)

### Changes Made

#### Resource System Extension
- Added `StoneNode` class in [`src/game/resources/stone.ts`](src/game/resources/stone.ts)
- Implemented `createStones()` factory function for batch creation
- Stone rocks spawn with seeded random placement (offset from trees to avoid overlap)

#### World Integration
- Modified [`src/game/world.ts`](src/game/world.ts):
  - Added `stones: StoneNode[]` array
  - Added `createStones()` method calling factory function
  - Added `getStones()` accessor

#### Player Integration
- Modified [`src/game/player.ts`](src/game/player.ts):
  - Added `stones: StoneNode[]` property
  - Updated `getGatherables()` to return `...this.stones`
  - Added stone-specific audio (`playStoneGather()`)
  - Added stone-specific popup (`showStoneGathered()`)

#### UI Updates
- Modified [`src/ui/hud.ts`](src/ui/hud.ts):
  - Added stone count display element
  - Inventory subscription updates both wood and stone

#### Visual Feedback
- Trees pulse green when hovered
- Stones pulse gray when nearby
- Range indicators for gatherable resources

---

## STEP 5: Lumberjack NPC + Resource Stacking (Completed)

### Features Implemented

#### Stockpile Entity
- [`src/game/entities/stockpile.ts`](src/game/entities/stockpile.ts)
- Central storage structure (wooden box with posts and beams)
- Located at map center (0, 0)
- `add(resourceType, amount)` method
- `get(resourceType)` method for querying storage

#### Tribesman (Lumberjack) NPC
- [`src/game/entities/tribesman.ts`](src/game/entities/tribesman.ts)
- Finite State Machine (FSM): Idle → GoToTarget → Gather → GoToStockpile → Deposit
- Brown hat indicates wood-gathering job
- Carries up to 3 resources before depositing
- 1-second gather timer per resource
- Provider pattern for finding gatherables

#### HUD Updates
- Modified [`src/ui/hud.ts`](src/ui/hud.ts):
  - Added Lumberjack status display (ON/OFF)
  - Added Stockpile resource display

#### Input System (Fixed)
- Modified [`src/engine/input.ts`](src/engine/input.ts):
  - Pure `isPressedJustNow()` method (no mutation)
  - `endFrame()` called at END of each frame
  - Correct edge detection lifecycle

#### Game Loop Integration
- Modified [`src/engine/loop.ts`](src/engine/loop.ts):
  - `endFrame()` called after render, before next RAF
- Modified [`src/main.ts`](src/main.ts):
  - Tribesman instantiation and update loop
  - HUD update each frame

#### L-Key Worker Toggle
- Press L near a worker to toggle their job on/off
- 3.5 unit range check
- Worker mesh color indicates job type

---

## STEP 6: Miner NPC (Completed)

### Features Implemented

#### Miner NPC
- [`src/game/entities/tribesman.ts`](src/game/entities/tribesman.ts) - Same Tribesman class
- Gray hat indicates stone-gathering job
- Separate instance with `targetResourceType: 'stone'`

#### World Integration
- Modified [`src/game/world.ts`](src/game/world.ts):
  - Added `miner: Tribesman` property
  - Added `createMiner()` method
  - Miner positioned at x=-8 (opposite side from Lumberjack at x=5)
  - Added `getMiner()` and `getWorkers()` accessors

#### Input Toggle System
- Modified [`src/game/player.ts`](src/game/player.ts):
  - L-key now toggles nearest worker (Lumberjack OR Miner)
  - Distance check (3.5 units) to both workers
  - Toggles nearest if both in range

#### HUD Updates
- Modified [`src/ui/hud.ts`](src/ui/hud.ts):
  - Added Miner status display (ON/OFF)
  - Separate stone stockpile count
  - Both workers deposit to same stockpile

#### Test Checklist Verified
1. ✅ Two NPCs visible near stockpile
2. ✅ HUD shows "Lumberjack: OFF" and "Miner: OFF"
3. ✅ L-key near Lumberjack toggles only Lumberjack
4. ✅ L-key near Miner toggles only Miner
5. ✅ Both workers gather and deposit correctly
6. ✅ Stockpile shows both wood and stone counts

---

## STEP 7: Craft + Place Two Workbenches (Completed)

### Features Implemented

#### Workbench Entity
- [`src/game/entities/workbench.ts`](src/game/entities/workbench.ts)
- Two types: Lumber Workbench (5 wood, 2 stone) and Mining Workbench (2 wood, 5 stone)
- Simple mesh: flat top with 4 legs
- Brown color for lumber, gray for mining

#### Inventory Enhancements
- Modified [`src/game/inventory.ts`](src/game/inventory.ts):
  - `canAfford(wood, stone)` method
  - `spend(wood, stone)` method

#### Build Mode System
- **Toggle**: B key
- **Select**: 1 (Lumber), 2 (Mining)
- **Cancel**: ESC or B
- **Place**: Left click

#### Ghost Preview
- Raycasting against terrain mesh
- Semi-transparent ghost (opacity 0.5)
- Color indicates selected workbench type
- Hidden when:
  - Cursor outside terrain bounds
  - Too close to player (< 2 units)
  - Insufficient resources

#### Pointer Event Handling
- Build mode consumes pointer events
- Prevents radial menu/selection during build
- Left click triggers placement

#### Initial Resources
- Modified [`src/main.ts`](src/main.ts):
  - Player starts with 10 wood + 10 stone

#### World Integration
- Modified [`src/game/world.ts`](src/game/world.ts):
  - Added `workbenches: Workbench[]` array
  - Added `addWorkbench()` method
  - Added `getWorkbenches()` accessor

#### Controls Summary
| Key | Action |
|-----|--------|
| W/A/S/D | Move player |
| Mouse | Rotate camera (drag) |
| Scroll | Zoom in/out |
| E | Gather nearest resource |
| L | Toggle nearest worker |
| B | Toggle build mode |
| 1 | Select Lumber Workbench |
| 2 | Select Mining Workbench |
| Left Click | Place workbench (in build mode) |
| ESC | Cancel build mode |
| R | Reset player position |

---

## File Structure Summary

```
src/
├── main.ts                          # Game entry point, loop, entity instantiation
├── engine/
│   ├── input.ts                     # Keyboard/mouse input, edge detection
│   ├── loop.ts                      # Game loop with delta time
│   ├── renderer.ts                  # Three.js renderer, lighting, shadows
│   └── time.ts                      # Time tracking utilities
├── game/
│   ├── player.ts                    # Player movement, gathering, build mode
│   ├── terrain.ts                   # Procedural terrain generation
│   ├── inventory.ts                 # Player resource management
│   ├── world.ts                     # World scene, entity coordination
│   ├── resources/
│   │   ├── gatherable.ts           # Gatherable interface
│   │   ├── tree.ts                 # Tree resource (wood)
│   │   └── stone.ts                # Stone resource (rock)
│   └── entities/
│       ├── stockpile.ts             # Central storage structure
│       ├── tribesman.ts             # NPC worker (Lumberjack/Miner)
│       └── workbench.ts             # Crafting stations
├── ui/
│   ├── hud.ts                       # Resource counters, worker status
│   ├── popup.ts                     # Floating text feedback
│   └── radialMenu.ts               # Drag-to-select marking menu
└── audio/
    └── audio.ts                     # Sound effects (Web Audio API)
```

---

## Key Design Patterns

### 1. Provider Pattern
- [`src/game/world.ts`](src/game/world.ts) provides `getGatherables()` to NPCs
- NPCs call this function each frame for fresh data
- Enables dynamic world updates

### 2. Finite State Machine (FSM)
- Tribesman NPC uses FSM with 5 states: Idle, GoToTarget, Gather, GoToStockpile, Deposit
- Clean state transitions with guard conditions

### 3. Edge-Triggered Input
- `isPressedJustNow()` returns true only on key press (not hold)
- `endFrame()` snapshots state at frame end
- Multiple systems can safely call edge detection

### 4. Interface-Based Resource System
- All resources implement `Gatherable` interface
- Generic handling in Player and RadialMenu
- Easy to add new resource types

### 5. Pointer Capture
- Radial menu and build mode use pointer capture
- Robust tracking even when cursor leaves canvas

---

## Controls Reference

| Category | Key | Action |
|----------|-----|--------|
| **Movement** | W/A/S/D or Arrows | Move player |
| **Camera** | Mouse Drag | Rotate view |
| | Scroll | Zoom in/out |
| **Gathering** | E | Gather nearest resource |
| | Drag Up | Radial: Gather |
| | Drag Down | Radial: Inspect |
| | Drag Right | Radial: Cancel |
| **Workers** | L | Toggle nearest worker |
| **Building** | B | Toggle build mode |
| | 1 | Select Lumber Workbench |
| | 2 | Select Mining Workbench |
| | Left Click | Place workbench |
| | ESC | Cancel build mode |
| **System** | R | Reset player position |

---

## Technical Notes

### Gathering Range
- Player: 2.0 units to resources
- Worker: 2.5 units to resources
- Stockpile: 3.0 units for deposit

### Worker Capacity
- Carries up to 3 resources before depositing
- 1-second gather timer per resource

### Terrain
- Size: 50x50 units
- Height range: 0 to 3 units (amplitude 3)
- 20 trees, 15 stones spawned

### Build Mode Validation
- Must be within terrain bounds
- Must be > 2 units from player
- Must have sufficient resources

---

## Next Steps (Not Yet Implemented)

- STEP 8: Workbench interaction (assign workers)
- STEP 9: Save/Load system (localStorage)
- STEP 10: Settings panel (volume, graphics)
- STEP 11: Particle effects (ambient, gather, footsteps)
- STEP 12: Additional structures (campfire, shelter)

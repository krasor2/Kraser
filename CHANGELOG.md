## v0.0.X - STEP 3.3: Drag-Only Marking Menu

### Changed
- Radial menu now requires drag gesture (marking menu style)
- Click-to-open removed, ESC close removed
- Drag beyond 12px deadzone shows menu
- 3-wedge selection via direction (up=🪵, down=ℹ️, right=✖)

---

## v0.0.4 - STEP 3: Mobile-like Interaction UX

### Added
- Click/tap tree to select (raycasting for mouse/touch interaction)
- Visual highlight effects (trees glow when hovered/selected)
- Radial context menu for tree actions (Gather, Inspect, Close)
- Audio tick sounds on menu navigation

### Changed
- Input system now handles both keyboard and pointer events
- Tree selection state managed separately from player proximity

### Technical
- New module: src/ui/radialMenu.ts
- Pointer event handlers for click, move, contextmenu
- Raycaster-based tree picking from camera

## v0.0.3 - STEP 2: First Fun Loop

### Fixed
- TreeNode.canGather() now properly calculates world position via updateMatrixWorld/getWorldPosition
- Player.update() uses tree.canGather(GATHER_RANGE) instead of hardcoded distance < 2

### Added
- GATHER_RANGE constant (2.0 units) for consistent gathering distance
- Inventory system with wood counter
- Tree resource nodes (cylinder trunk + cone foliage)
- 20 trees spawn deterministically on terrain
- HUD showing wood count (🪵 icon)
- Popup feedback "+1 🪵" when gathering
- WebAudio plink sound on gather
- E key interaction to gather trees
- Player bounds clamping (prevents leaving terrain)

### Changed
- Player now includes tree gathering and bounds logic
- Camera referenced for popup 3D-to-2D projection

### Technical
- New modules: inventory.ts, audio/audio.ts, game/resources/tree.ts, ui/hud.ts, ui/popup.ts
- Simple seeded pseudo-random for tree placement
- DOM-based lightweight UI overlay

## v0.0.2 - STEP 1: Terrain + Grounding

### Added
- Procedural heightmap terrain mesh with seeded noise
- Terrain settings: seed (12345), amplitude (3), frequency (0.1), size (50), resolution (64)
- terrain.getHeightAt(x, z) function for height queries
- Deterministic terrain generation (same seed = same terrain)

### Changed
- Flat ground replaced with procedural terrain
- Player now follows terrain height (no falling/hovering)
- Camera follows player smoothly with varying Y position

### Technical
- New Terrain class in src/game/terrain.ts
- Simple seeded pseudo-random noise function (no external dependencies)
- Proper vertex normals for correct lighting

## v0.0.1 - STEP 0: Vertical Slice Foundation

### Added
- Initial Git repository setup
- Vite + TypeScript + Three.js project structure
- Modular folder architecture (engine/, game/, ui/, assets/)
- Three.js renderer with resize handling
- Delta time management system
- Keyboard input handler (WASD/Arrow keys)
- Mouse wheel zoom support
- Game loop with requestAnimationFrame
- Ground plane with grid helper
- Player mesh with smooth movement physics
- Isometric camera with smooth follow and zoom
- Development server configuration

### Features
- Player movement with acceleration and deceleration
- Ground-constrained player (no falling)
- Smooth camera follow with configurable lerp
- Zoom range: 5-20 units

### Technical
- Clean, modular code structure
- No external dependencies beyond Three.js
- Type-safe TypeScript implementation
- Vite for fast development and building

### Controls
- WASD / Arrow Keys: Move player
- Mouse Wheel: Zoom in/out
- R: Reset player position

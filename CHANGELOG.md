# Changelog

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

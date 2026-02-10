# Kraser

A Three.js TypeScript game prototype built with Vite.

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## Controls

### Movement
- **WASD** or **Arrow Keys**: Move player
- **Mouse Wheel**: Zoom in/out

### Interaction
- **Drag on tree** → Shows radial menu (marking menu style)
  - Drag up: Gather 🪵
  - Drag down: Inspect ℹ️
  - Drag right: Cancel ✖
- Release to execute action
- Deadzone (12px) prevents accidental menu opening

### Other
- **R**: Reset player position

## Project Structure

```
src/
├── engine/     # Core systems (renderer, loop, input, time)
├── game/       # Game objects (world, player, camera)
├── ui/         # UI components
└── assets/     # Assets (textures, models, sounds)
```

## Requirements

- Node.js 18+
- npm 9+

## License

MIT

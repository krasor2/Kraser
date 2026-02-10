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
- **Click/Tap** tree: Select tree
- **E**: Gather wood from nearby trees
- Radial Menu:
  - **Gather**: Collect resources from selected tree
  - **Inspect**: View tree details
  - **Click center/outside**: Close menu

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

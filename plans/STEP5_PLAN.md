# STEP 5 Plan: Tribe MVP - Lumberjack NPC (Final Corrected)

## A) Updated Input API Spec

### The Problem (Previous Design)
Calling `sync()` at frame START made `prevKeys` identical to `keys`, missing "just pressed" detection.

### Correct Lifecycle: END of Frame

```typescript
// src/engine/input.ts
export class Input {
  private keys: Map<string, boolean> = new Map();
  private prevKeys: Map<string, boolean> = new Map();  // Snapshot from PREVIOUS frame

  constructor() {
    window.addEventListener('keydown', (e) => this.keys.set(e.code, true));
    window.addEventListener('keyup', (e) => this.keys.set(e.code, false));
  }

  isDown(code: string): boolean {
    return this.keys.get(code) ?? false;
  }

  isPressedJustNow(code: string): boolean {
    const isDown = this.keys.get(code) ?? false;
    const wasDown = this.prevKeys.get(code) ?? false;
    // PURE CHECK: current is DOWN && previous was NOT DOWN = rising edge
    return isDown && !wasDown;
  }

  // Called ONCE at END of each frame
  endFrame(): void {
    this.prevKeys = new Map(this.keys);  // Snapshot for next frame
  }
}
```

### Why This Works
1. **Frame N start**: `prevKeys` contains Frame N-1 state
2. **During Frame N**: User presses L → `keys.set('KeyL', true)`
3. **Frame N update**: `isPressedJustNow('KeyL')` → `true && !false` = true ✓
4. **Frame N end**: `endFrame()` copies `keys` → `prevKeys`
5. **Frame N+1**: `prevKeys` now has KeyL=true, so `isPressedJustNow` = false

### Multiple Callers Safe
- `isPressedJustNow()` is **pure** - no mutation
- Multiple systems can call it in same frame, all get same result
- Only `endFrame()` mutates state, and it's called once per frame

---

## B) Updated Game Loop Order

```typescript
// src/engine/loop.ts
export function gameLoop() {
  // 1. Process input events (keydown/up already stored in Input.keys)

  // 2. Game updates - read input freely, isPressedJustNow works correctly
  player.update(delta);
  tribesman.update(delta);
  world.update(delta);

  // 3. Render
  renderer.render();

  // 4. END OF FRAME - only place where prevKeys is updated
  input.endFrame();

  requestAnimationFrame(gameLoop);
}
```

### Key Principle
- `endFrame()` called **after** all updates, **before** next frame
- `prevKeys` always represents "state at end of previous frame"
- `isPressedJustNow()` correctly detects rising edges within frame

---

## C) Confirmed: Multiple Systems Safe

```typescript
// In player.update()
if (input.isPressedJustNow('KeyL')) {
  // First caller gets true, consumes nothing
}

// In hud.update()
if (input.isPressedJustNow('KeyL')) {
  // Second caller also gets true, no side effects
}

// In tribesman.update()  
if (input.isPressedJustNow('KeyL')) {
  // Third caller also gets true
}
```

All three calls return `true` once per keypress. No state is consumed because `isPressedJustNow()` has no side effects.

---

## D) Lines Changed from Previous Plan

| Section | Old Content | New Content |
|---------|-------------|-------------|
| **A) Corrected Input Edge-Trigger** | `sync()` called at START | `endFrame()` called at END |
| **Input code example** | `sync(): void { this.prevKeys = new Map(this.keys); }` | `endFrame(): void { this.prevKeys = new Map(this.keys); }` |
| **B) File Responsibilities** | `loop.ts: call input.sync()` | `loop.ts: call input.endFrame()` |
| **D) Updated Minimal Checklist** | `input.sync()` at start of frame | `input.endFrame()` at end of frame |
| **Game Loop Integration** | Showed `sync()` before updates | Showed `endFrame()` after render, before RAF |

**All other sections unchanged** - the provider pattern, FSM, World wiring, HUD, and test checklist remain valid.

---

## E) Quick Reference: Input Lifecycle

```
Timeline:
─────────────────────────────────────────────────────────────────►
Frame N-1     Frame N                          Frame N+1
    │            │                                 │
    │   endFrame()                                │
    │   prevKeys = keys                           │
    │            │                                 │
    │            │  User presses L                 │
    │            │  keys.set('KeyL', true)         │
    │            │                                 │
    │            │  isPressedJustNow('KeyL')       │
    │            │  → true && !false = true ✓      │
    │            │                                 │
    │            │  game updates...                │
    │            │                                 │
    │            │  render...                      │
    │            │                                 │
    │            │  endFrame()                     │
    │            │  prevKeys = keys                │
    │            │                                 │
    │            │                    isPressedJustNow('KeyL')
    │            │                    → true && true = false
```

---

## F) Updated Architecture Summary

```
main.ts
    ↓ (creates)
World
    ├─ getGatherables: () => Gatherable[]  ← provider for Tribesman
    ├─ Tribesman
    │   ├─ getGatherables() each frame
    │   ├─ find nearest wood gatherable
    │   └─ FSM: Idle → GoToTarget → Gather → GoToStockpile → Deposit
    └─ Stockpile
        └─ Map<string, number> storage

loop.ts
    ├─ player.update()
    ├─ tribesman.update()
    ├─ world.update()
    ├─ render()
    └─ input.endFrame()  ← snapshot keys for next frame

player.ts
    └─ input.isPressedJustNow('KeyL')  ← pure check, no mutation

hud.ts
    └─ tribesman.isJobActive() status line
```

---

## G) Implementation Checklist (Unchanged from Previous)

### Phase 1: Foundation
- [ ] Create `src/game/entities/stockpile.ts`
- [ ] Create `src/game/entities/tribesman.ts`

### Phase 2: Input System (endFrame pattern)
- [ ] Modify `src/engine/input.ts` - add `endFrame()`, refactor to pure `isPressedJustNow()`
- [ ] Modify `src/engine/loop.ts` - call `input.endFrame()` after render

### Phase 3: World Integration
- [ ] Modify `src/game/world.ts` - add provider, instantiate entities

### Phase 4: Player Interaction
- [ ] Modify `src/game/player.ts` - use `isPressedJustNow('KeyL')`

### Phase 5: HUD
- [ ] Modify `src/ui/hud.ts` - add job status line

### Phase 6: Testing
- [ ] Verify 12 test checklist items
- [ ] Single commit cleanly applies

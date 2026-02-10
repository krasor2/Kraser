# STEP 4+ Roadmap: Cozy Tribe Game

## Project State (STEP 3 Complete)
- ✅ Three.js + TypeScript + Vite
- ✅ Procedural terrain + player grounding
- ✅ Movement + follow camera + zoom
- ✅ Trees → Wood gather + HUD + popup + plink
- ✅ Drag-only radial menu (Up Gather, Down Inspect, Right Cancel)
- ✅ Icon highlight via `.radial-action.selected`
- ✅ Fixed listener lifecycle, pointer capture, no canvas globals

---

## STEP 4: Second Resource - Stone

**Goal:** Add stone as a second gatherable resource to expand gameplay loop.

**Definition of Done:**
- Stone rocks spawn on terrain with seeded random placement
- Radial menu on stone shows Gather/Inspect/Cancel
- Gathering stone adds to inventory
- HUD shows stone count
- Audio feedback on gather
- Popup shows "+1 Stone" at gather location

**Files Likely Touched:**
- `src/game/resources/stone.ts` (new)
- `src/game/world.ts` (stone spawning)
- `src/game/inventory.ts` (stone tracking)
- `src/ui/hud.ts` (stone display)
- `src/audio/audio.ts` (stone gather sound)
- `src/ui/popup.ts` (stone popup)

**Manual Test Checklist:**
- [ ] Walk to stone, verify range indicator shows
- [ ] Use radial menu on stone, verify gather works
- [ ] Check HUD shows stone count incrementing
- [ ] Verify popup appears at stone location
- [ ] Verify E key also gathers stone when nearby
- [ ] Verify stone disappears after gathering

---

## STEP 5: Resource Stacking Display

**Goal:** Update HUD to show stacked resources with counts (e.g., "🪵 ×5").

**Definition of Done:**
- HUD displays all resource types
- Each resource shows icon + count
- Smooth number updates on gather
- Compact layout that fits multiple resources

**Files Likely Touched:**
- `src/ui/hud.ts` (complete rewrite)
- `src/style.css` (HUD styling)

**Manual Test Checklist:**
- [ ] Gather multiple wood, verify count updates
- [ ] Gather multiple stone, verify count updates
- [ ] HUD remains readable with multiple resources
- [ ] No overlapping text or layout issues

---

## STEP 6: Third Resource - Berry Bush

**Goal:** Add berry bushes as a food resource with visual distinction.

**Definition of Done:**
- Berry bushes spawn with distinct appearance (low green sphere with red dots)
- Gatherable via radial menu
- Adds berries to inventory
- Different visual feedback than trees
- Food resource for potential hunger mechanic

**Files Likely Touched:**
- `src/game/resources/berryBush.ts` (new)
- `src/game/world.ts` (berry spawning)
- `src/game/inventory.ts` (berries tracking)
- `src/ui/hud.ts` (berries display)

**Manual Test Checklist:**
- [ ] Find berry bush, verify distinct appearance
- [ ] Gather berries, verify count in HUD
- [ ] Popup shows "+1 Berry" at location
- [ ] Audio feedback for berry gather
- [ ] Bush disappears after full harvest

---

## STEP 7: Simple Crafting Panel

**Goal:** Add a toggleable crafting panel (C key) showing recipes.

**Definition of Done:**
- Press C to open/close crafting panel
- Panel shows available recipes
- Recipes display cost (e.g., "3 Wood → 1 Plank")
- Click recipe to craft if resources available
- Resources deducted, item added (or counted in inventory)
- Visual feedback on success/failure

**Files Likely Touched:**
- `src/ui/craftingPanel.ts` (new)
- `src/engine/input.ts` (C key binding)
- `src/game/inventory.ts` (crafting methods)
- `src/style.css` (panel styling)
- `src/main.ts` or `src/game/world.ts` (panel initialization)

**Manual Test Checklist:**
- [ ] Press C, verify panel opens
- [ ] Press C again, verify panel closes
- [ ] Panel shows recipes with costs
- [ ] Click recipe with sufficient resources, verify crafting works
- [ ] Click recipe without resources, verify failure feedback
- [ ] Resources deducted after craft

---

## STEP 8: Build Mode - Place Simple Structures

**Goal:** Allow placing basic structures from inventory.

**Definition of Done:**
- Build mode toggle (B key)
- Ghost preview shows structure under cursor
- Left-click to place structure
- Structures persist in world
- Structure uses simple geometry (campfire, wooden post)
- Resource cost deducted on place

**Files Likely Touched:**
- `src/game/structures.ts` (new, structure management)
- `src/engine/input.ts` (B key binding)
- `src/game/world.ts` (structure spawning)
- `src/style.css` (build mode cursor)

**Manual Test Checklist:**
- [ ] Press B, verify build mode activates
- [ ] Move mouse, verify ghost preview follows
- [ ] Left-click, verify structure placed
- [ ] Verify resource cost deducted
- [ ] Structure persists in world
- [ ] Press ESC or B to cancel build mode

---

## STEP 9: Campfire - Lightable Structure

**Goal:** Make campfire structure lightable for atmosphere.

**Definition of Done:**
- Campfire can be ignited (action menu or proximity)
- Flame particle effect when lit
- Point light emanates from campfire
- Campfire can be extinguished
- Visual feedback for lit/unlit states

**Files Likely Touched:**
- `src/game/structures/campfire.ts` (new)
- `src/game/structures.ts` (structure base class)
- `src/audio/audio.ts` (fire sounds)
- `src/engine/renderer.ts` (lighting support)

**Manual Test Checklist:**
- [ ] Build campfire, verify it appears unlit
- [ ] Ignite campfire, verify flame particles
- [ ] Verify point light illuminates surroundings
- [ ] Extinguish campfire, verify effects stop
- [ ] Audio feedback for ignite/extinguish

---

## STEP 10: Save/Load System

**Goal:** Persist game state to localStorage.

**Definition of Done:**
- Auto-save every 30 seconds
- Manual save (Ctrl+S)
- Save includes: player position, inventory, placed structures, gathered resources
- Load restores exact state
- Visual indicator for save in progress
- Handle empty save gracefully

**Files Likely Touched:**
- `src/game/saveSystem.ts` (new)
- `src/game/world.ts` (save integration)
- `src/ui/hud.ts` (save indicator)
- `src/engine/input.ts` (Ctrl+S binding)

**Manual Test Checklist:**
- [ ] Play game, gather resources, build structures
- [ ] Verify auto-save indicator appears
- [ ] Refresh page, verify load works
- [ ] Verify player position restored
- [ ] Verify inventory restored
- [ ] Verify structures restored
- [ ] Manual save (Ctrl+S) works

---

## STEP 11: UI Polish - Settings Panel

**Goal:** Add settings for audio, graphics, controls.

**Definition of Done:**
- Settings panel accessible (Escape menu)
- Master volume slider
- Music volume slider
- SFX volume slider
- Simple graphics quality toggle
- Control hints display

**Files Likely Touched:**
- `src/ui/settingsPanel.ts` (new)
- `src/audio/audio.ts` (volume methods)
- `src/style.css` (settings styling)
- `src/main.ts` (settings initialization)

**Manual Test Checklist:**
- [ ] Open settings panel
- [ ] Adjust volumes, verify audio changes
- [ ] Toggle graphics, verify visual change
- [ ] Control hints show correct keys
- [ ] Close settings, game continues

---

## STEP 12: Visual Polish - Particle Effects

**Goal:** Add ambient and interaction particles.

**Definition of Done:**
- Ambient particles (fireflies at night, leaves in wind)
- Gather particles (sparkles on collect)
- Footstep particles (dust when walking)
- Smooth, cozy aesthetic

**Files Likely Touched:**
- `src/engine/particles.ts` (new)
- `src/game/world.ts` (particle integration)
- `src/game/player.ts` (footstep particles)
- `src/game/resources/tree.ts` (gather particles)

**Manual Test Checklist:**
- [ ] Ambient particles visible in world
- [ ] Gather action shows sparkle particles
- [ ] Walking shows dust particles
- [ ] Particles don't impact performance
- [ ] Particles feel "cozy" not overwhelming

---

## Summary

| Step | Focus | Key Deliverable |
|------|-------|-----------------|
| 4 | Second Resource | Stone rocks with gather |
| 5 | UI Enhancement | Stacked resource display |
| 6 | Third Resource | Berry bushes with food |
| 7 | Crafting | Toggleable crafting panel |
| 8 | Building | Place structures in world |
| 9 | Atmosphere | Lightable campfire |
| 10 | Persistence | Save/Load to localStorage |
| 11 | Settings | Audio/Graphics controls |
| 12 | Polish | Particle effects |

**Total Steps: 9** (STEP 4-12)

Each step is designed to be:
- Small enough for a single commit
- Testable within 5-10 minutes
- Focused on one clear outcome
- Building toward the cozy tribe game vision

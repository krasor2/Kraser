/**
 * RadialMenu - Drag-to-Select Marking Menu for Gatherable Resources
 * DOM overlay that appears when dragging from trees, stones, or any Gatherable
 * 
 * Interaction Model:
 * 1. User pointerdowns on gatherable → nothing visible yet
 * 2. User drags beyond DEADZONE_PX (12px) → menu appears at start position
 * 3. User continues dragging to select a wedge direction
 * 4. User pointerups → action executes OR cancels if no selection
 */

import * as THREE from 'three';
import { Gatherable } from '../game/resources/gatherable';
import { audio } from '../audio/audio';

// Gesture Constants
const DEADZONE_PX = 12;           // pixels to move before menu appears
const MENU_RADIUS = 60;           // radius of the menu for visual purposes
const MENU_VERTICAL_OFFSET = 90;  // move menu clearly above gesture origin
const MENU_EDGE_PADDING = 8;

type RadialMenuDependencies = {
  getGatherables: () => Gatherable[];
  getPlayerPosition: () => THREE.Vector3;
};

export class RadialMenu {
  private container: HTMLElement;
  private menu: HTMLElement;
  private camera: THREE.Camera;
  private canvas: HTMLCanvasElement;
  private getGatherables: () => Gatherable[];
  private getPlayerPosition: () => THREE.Vector3;
  
  // Gesture State Machine
  private gestureState: 'idle' | 'gesture' | 'visible' = 'idle';
  private gestureStart: { x: number; y: number } | null = null;
  private gestureTarget: Gatherable | null = null;
  private selectedWedge: number = -1; // -1 = none, 0-2 for wedges
  private activePointerId: number | null = null;
  
  // Action visual elements
  private actionElements: HTMLElement[] = [];
  private gatherIconElement!: HTMLElement;

  // Stable DOM listener references
  private readonly onPointerDown = (event: PointerEvent): void => this.handlePointerDown(event);
  private readonly onPointerMove = (event: PointerEvent): void => this.handlePointerMove(event);
  private readonly onPointerUp = (event: PointerEvent): void => this.endGesture(event, true);
  private readonly onPointerCancel = (event: PointerEvent): void => this.endGesture(event, false);
  
  // Callbacks
  private onGather?: (resource: Gatherable) => void;
  private onInspect?: (resource: Gatherable) => void;

  constructor(camera: THREE.Camera, canvas: HTMLCanvasElement, dependencies: RadialMenuDependencies) {
    this.camera = camera;
    this.canvas = canvas;
    this.getGatherables = dependencies.getGatherables;
    this.getPlayerPosition = dependencies.getPlayerPosition;
    this.container = this.createContainer();
    this.menu = this.createMenu();
    
    // Add gesture event listeners to canvas
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerCancel);
    this.canvas.addEventListener('pointerleave', this.onPointerCancel);
  }

  private createContainer(): HTMLElement {
    const container = document.createElement('div');
    container.id = 'radial-menu-container';
    container.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 950;
      overflow: hidden;
    `;
    document.body.appendChild(container);
    return container;
  }

  private createMenu(): HTMLElement {
    const menu = document.createElement('div');
    menu.id = 'radial-menu';
    menu.style.cssText = `
      position: absolute;
      width: ${MENU_RADIUS * 2}px;
      height: ${MENU_RADIUS * 2}px;
      border-radius: 50%;
      background: rgba(30, 30, 30, 0.85);
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
      display: none;
      opacity: 0;
      transform: scale(0.8);
      transition: opacity 0.15s ease-out, transform 0.15s ease-out;
      pointer-events: none;
    `;

    // Create action icon elements
    // Gather icon (will be updated based on target)
    const gatherAction = { action: 'gather', icon: '', position: { x: MENU_RADIUS, y: MENU_RADIUS - 34 } };
    const gatherEl = document.createElement('div');
    gatherEl.className = 'radial-action';
    gatherEl.dataset.action = gatherAction.action;
    gatherEl.textContent = gatherAction.icon;
    gatherEl.style.cssText = `
      position: absolute;
      left: ${gatherAction.position.x - 20}px;
      top: ${gatherAction.position.y - 20}px;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      transition: all 0.15s ease;
      pointer-events: none;
    `;
    this.gatherIconElement = gatherEl;
    this.actionElements.push(gatherEl);
    menu.appendChild(gatherEl);

    // Inspect icon
    const inspectAction = { action: 'inspect', icon: 'ℹ️', position: { x: MENU_RADIUS, y: MENU_RADIUS + 24 } };
    const inspectEl = document.createElement('div');
    inspectEl.className = 'radial-action';
    inspectEl.dataset.action = inspectAction.action;
    inspectEl.textContent = inspectAction.icon;
    inspectEl.style.cssText = `
      position: absolute;
      left: ${inspectAction.position.x - 20}px;
      top: ${inspectAction.position.y - 20}px;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      transition: all 0.15s ease;
      pointer-events: none;
    `;
    this.actionElements.push(inspectEl);
    menu.appendChild(inspectEl);

    // Cancel icon
    const cancelAction = { action: 'cancel', icon: '✖', position: { x: MENU_RADIUS + 34, y: MENU_RADIUS } };
    const cancelEl = document.createElement('div');
    cancelEl.className = 'radial-action';
    cancelEl.dataset.action = cancelAction.action;
    cancelEl.textContent = cancelAction.icon;
    cancelEl.style.cssText = `
      position: absolute;
      left: ${cancelAction.position.x - 20}px;
      top: ${cancelAction.position.y - 20}px;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      transition: all 0.15s ease;
      pointer-events: none;
    `;
    this.actionElements.push(cancelEl);
    menu.appendChild(cancelEl);

    // Center indicator
    const center = document.createElement('div');
    center.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      width: 8px;
      height: 8px;
      background: rgba(255, 255, 255, 0.3);
      border-radius: 50%;
      transform: translate(-50%, -50%);
      pointer-events: none;
    `;
    menu.appendChild(center);

    this.container.appendChild(menu);
    return menu;
  }

  /**
   * Update gather icon based on target type
   */
  private updateGatherIcon(): void {
    if (this.gestureTarget) {
      this.gatherIconElement.textContent = this.gestureTarget.gatherIcon;
    }
  }

  /**
   * Handle pointer down - start gesture if on valid gatherable
   */
  private handlePointerDown(event: PointerEvent): void {
    if (event.button !== 0 || this.gestureState !== 'idle') {
      return;
    }

    // Calculate mouse position in normalized device coordinates
    const rect = this.canvas.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    );

    // Raycast to find gatherable under cursor
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, this.camera);

    const gatherables = this.getGatherables();
    const meshes: THREE.Object3D[] = [];
    
    for (const g of gatherables) {
      if (!g.isCollected) {
        meshes.push(g.getMesh());
      }
    }

    const intersects = raycaster.intersectObjects(meshes, true);

    if (intersects.length > 0) {
      const clickedObject = intersects[0].object;

      for (const g of gatherables) {
        if (!g.isCollected && this.isMeshChildOf(g.getMesh(), clickedObject)) {
          // Check if player is within gather range using resource-specific range
          const playerPos = this.getPlayerPosition();
          if (g.canGather(g.gatherRange, playerPos)) {
            // Start gesture
            this.gestureState = 'gesture';
            this.gestureStart = { x: event.clientX, y: event.clientY };
            this.gestureTarget = g;
            this.selectedWedge = -1;
            this.activePointerId = event.pointerId;
            
            // Capture pointer to track outside canvas
            if (!this.canvas.hasPointerCapture(event.pointerId)) {
              this.canvas.setPointerCapture(event.pointerId);
            }
          }
          break;
        }
      }
    }
  }

  /**
   * Handle pointer move - track gesture and update wedge selection
   */
  private handlePointerMove(event: PointerEvent): void {
    if (this.activePointerId !== null && event.pointerId !== this.activePointerId) {
      return;
    }

    if (this.gestureState === 'idle' || !this.gestureStart) {
      return;
    }

    const dx = event.clientX - this.gestureStart.x;
    const dy = event.clientY - this.gestureStart.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (this.gestureState === 'gesture') {
      // Still in deadzone - no visual feedback yet
      if (distance > DEADZONE_PX) {
        // Crossed deadzone - show menu
        this.gestureState = 'visible';
        this.updateGatherIcon();
        this.showMenuAt(this.gestureStart.x, this.gestureStart.y);
      }
    }

    if (this.gestureState === 'visible') {
      // Explicit directional mapping
      this.selectedWedge = this.getWedgeFromDirection(dx, dy);
      this.updateWedgeSelection();
    }
  }

  /**
   * Finalize gesture on pointer up/cancel/leave
   */
  private endGesture(event: PointerEvent, executeSelection: boolean): void {
    if (this.activePointerId !== null && event.pointerId !== this.activePointerId) {
      return;
    }

    if (this.gestureState === 'idle') {
      return;
    }

    // Release pointer capture before state reset
    if (this.activePointerId !== null && this.canvas.hasPointerCapture(this.activePointerId)) {
      this.canvas.releasePointerCapture(this.activePointerId);
    }

    if (executeSelection && this.gestureState === 'visible' && this.selectedWedge >= 0) {
      // Execute action based on selected wedge
      this.executeWedgeAction(this.selectedWedge);
    }

    // Always close menu and reset state
    this.hide();
    this.resetGesture();
  }

  /**
   * Explicit directional mapping without modulo sectors.
   * Up => Gather, Down => Inspect, Right => Cancel
   */
  private getWedgeFromDirection(dx: number, dy: number): number {
    const angle = Math.atan2(dy, dx);

    // Right-facing cone (±60°)
    if (angle >= -Math.PI / 3 && angle <= Math.PI / 3) {
      return 2;
    }

    // Remaining half-plane split into Up / Down
    if (angle < -Math.PI / 3) {
      return 0;
    }

    return 1;
  }

  /**
   * Show menu at screen position (appears at gesture start)
   */
  private showMenuAt(screenX: number, screenY: number): void {
    audio.playMenuOpen();
    
    // Position menu anchored to gesture start, but clearly above the object
    const unclampedLeft = screenX - MENU_RADIUS;
    const unclampedTop = screenY - MENU_RADIUS - MENU_VERTICAL_OFFSET;
    const maxLeft = window.innerWidth - MENU_RADIUS * 2 - MENU_EDGE_PADDING;
    const maxTop = window.innerHeight - MENU_RADIUS * 2 - MENU_EDGE_PADDING;
    const left = THREE.MathUtils.clamp(unclampedLeft, MENU_EDGE_PADDING, maxLeft);
    const top = THREE.MathUtils.clamp(unclampedTop, MENU_EDGE_PADDING, maxTop);

    this.menu.style.left = `${left}px`;
    this.menu.style.top = `${top}px`;
    this.menu.style.display = 'block';
    
    // Trigger fade in
    requestAnimationFrame(() => {
      this.menu.style.opacity = '1';
      this.menu.style.transform = 'scale(1)';
    });
  }

  /**
   * Update action icon selection highlighting
   */
  private updateWedgeSelection(): void {
    for (let i = 0; i < 3; i++) {
      const actionEl = this.actionElements[i];
      if (i === this.selectedWedge) {
        actionEl.classList.add('selected');
      } else {
        actionEl.classList.remove('selected');
      }
    }
  }

  /**
   * Execute action based on wedge selection
   * Wedge 0: Gather, Wedge 1: Inspect, Wedge 2: Cancel
   */
  private executeWedgeAction(wedge: number): void {
    if (!this.gestureTarget) return;

    switch (wedge) {
      case 0: // Gather
        if (this.onGather) this.onGather(this.gestureTarget);
        break;
      case 1: // Inspect
        if (this.onInspect) this.onInspect(this.gestureTarget);
        break;
      case 2: // Cancel/Close - just do nothing
        break;
    }
  }

  /**
   * Reset gesture state
   */
  private resetGesture(): void {
    this.gestureState = 'idle';
    this.gestureStart = null;
    this.gestureTarget = null;
    this.selectedWedge = -1;
    this.activePointerId = null;
  }

  /**
   * Hide radial menu with animation
   */
  hide(): void {
    this.menu.style.opacity = '0';
    this.menu.style.transform = 'scale(0.8)';
    
    setTimeout(() => {
      this.menu.style.display = 'none';
    }, 150);
  }

  /**
   * Check if menu is currently visible
   */
  isVisible(): boolean {
    return this.menu.style.display === 'block';
  }

  /**
   * Set callback for gather action
   */
  setOnGather(callback: (resource: Gatherable) => void): void {
    this.onGather = callback;
  }

  /**
   * Set callback for inspect action
   */
  setOnInspect(callback: (resource: Gatherable) => void): void {
    this.onInspect = callback;
  }

  /**
   * Check if object is a child of parent (including nested children)
   */
  private isMeshChildOf(parent: THREE.Object3D, child: THREE.Object3D): boolean {
    let current: THREE.Object3D | null = child;
    while (current) {
      if (current === parent) {
        return true;
      }
      current = current.parent;
    }
    return false;
  }

  /**
   * Destroy the radial menu and clean up
   */
  destroy(): void {
    if (this.activePointerId !== null && this.canvas.hasPointerCapture(this.activePointerId)) {
      this.canvas.releasePointerCapture(this.activePointerId);
    }

    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerCancel);
    this.canvas.removeEventListener('pointerleave', this.onPointerCancel);

    this.menu.remove();
    this.container.remove();
  }
}

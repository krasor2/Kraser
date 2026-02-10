/**
 * RadialMenu - Drag-to-Select Marking Menu for Tree Actions
 * DOM overlay that appears when dragging from a tree
 * 
 * Interaction Model:
 * 1. User pointerdowns on tree → nothing visible yet
 * 2. User drags beyond DEADZONE_PX (12px) → menu appears at start position
 * 3. User continues dragging to select a wedge direction
 * 4. User pointerups → action executes OR cancels if no selection
 */

import * as THREE from 'three';
import { TreeNode, GATHER_RANGE } from '../game/resources/tree';
import { audio } from '../audio/audio';

// Gesture Constants
const DEADZONE_PX = 12;           // pixels to move before menu appears
const WEDGE_ANGLE = Math.PI / 3;  // 60° per wedge, 3 wedges total
const MENU_RADIUS = 60;           // radius of the menu for visual purposes
const MENU_VERTICAL_OFFSET = 90;  // move menu clearly above gesture origin
const MENU_EDGE_PADDING = 8;

type RadialMenuDependencies = {
  getTrees: () => TreeNode[];
  getPlayerPosition: () => THREE.Vector3;
};

export class RadialMenu {
  private container: HTMLElement;
  private menu: HTMLElement;
  private camera: THREE.Camera;
  private canvas: HTMLCanvasElement;
  private getTrees: () => TreeNode[];
  private getPlayerPosition: () => THREE.Vector3;
  
  // Gesture State Machine
  private gestureState: 'idle' | 'gesture' | 'visible' = 'idle';
  private gestureStart: { x: number; y: number } | null = null;
  private gestureTree: TreeNode | null = null;
  private selectedWedge: number = -1; // -1 = none, 0-2 for wedges
  private activePointerId: number | null = null;
  
  // Wedge visual elements
  private wedgeElements: HTMLElement[] = [];
  private wedgeLabels: HTMLElement[] = [];

  // Stable DOM listener references
  private readonly onPointerDown = (event: PointerEvent): void => this.handlePointerDown(event);
  private readonly onPointerMove = (event: PointerEvent): void => this.handlePointerMove(event);
  private readonly onPointerUp = (event: PointerEvent): void => this.endGesture(event, true);
  private readonly onPointerCancel = (event: PointerEvent): void => this.endGesture(event, false);
  
  // Callbacks
  private onGather?: (tree: TreeNode) => void;
  private onInspect?: (tree: TreeNode) => void;

  constructor(camera: THREE.Camera, canvas: HTMLCanvasElement, dependencies: RadialMenuDependencies) {
    this.camera = camera;
    this.canvas = canvas;
    this.getTrees = dependencies.getTrees;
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

    // Create wedge elements for visual pie chart
    for (let i = 0; i < 3; i++) {
      const wedge = document.createElement('div');
      wedge.className = 'radial-menu-wedge';
      wedge.style.cssText = `
        position: absolute;
        top: 50%;
        left: 50%;
        width: 0;
        height: 0;
        transform-origin: 0 0;
        pointer-events: none;
      `;
      
      const label = document.createElement('div');
      label.className = 'radial-menu-label';
      label.style.cssText = `
        position: absolute;
        color: white;
        font-size: 14px;
        pointer-events: none;
        text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
        user-select: none;
      `;
      
      this.wedgeElements.push(wedge);
      this.wedgeLabels.push(label);
      menu.appendChild(wedge);
      menu.appendChild(label);
    }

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
   * Handle pointer down - start gesture if on valid tree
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

    // Raycast to find tree under cursor
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, this.camera);

    const treeMeshes: THREE.Object3D[] = [];
    const trees: TreeNode[] = this.getTrees();
    
    for (const tree of trees) {
      if (!tree.isCollected) {
        treeMeshes.push(tree.getMesh());
      }
    }

    const intersects = raycaster.intersectObjects(treeMeshes, true);

    if (intersects.length > 0) {
      const clickedObject = intersects[0].object;

      for (const tree of trees) {
        if (!tree.isCollected && this.isMeshChildOf(tree.getMesh(), clickedObject)) {
          // Check if player is within gather range
          const playerPos = this.getPlayerPosition();
          if (tree.canGather(GATHER_RANGE, playerPos)) {
            // Start gesture
            this.gestureState = 'gesture';
            this.gestureStart = { x: event.clientX, y: event.clientY };
            this.gestureTree = tree;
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
    
    // Position menu anchored to gesture start, but clearly above the tree/object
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

    // Draw wedges
    this.drawWedges();
  }

  /**
   * Draw pie chart wedges
   */
  private drawWedges(): void {
    const wedgeLabels = ['🪵', 'ℹ️', '✖'];
    const wedgeStartAnglesDeg = [-120, 60, -30]; // Up, Down, Right centers at -90, +90, 0
    const labelPositions = [
      { x: MENU_RADIUS, y: MENU_RADIUS - 34 }, // Up
      { x: MENU_RADIUS, y: MENU_RADIUS + 24 }, // Down
      { x: MENU_RADIUS + 34, y: MENU_RADIUS - 4 } // Right
    ];

    for (let i = 0; i < 3; i++) {
      const wedge = this.wedgeElements[i];
      const label = this.wedgeLabels[i];
      
      // Draw wedge using conic gradient (selection color set in updateWedgeSelection)
      wedge.style.background = this.getWedgeBackground(false);
      
      // Position and rotate wedge
      wedge.style.width = `${MENU_RADIUS}px`;
      wedge.style.height = `${MENU_RADIUS}px`;
      wedge.style.transform = `translate(-50%, -50%) rotate(${wedgeStartAnglesDeg[i]}deg)`;
      
      // Position label
      label.textContent = wedgeLabels[i];
      label.style.left = `${labelPositions[i].x}px`;
      label.style.top = `${labelPositions[i].y}px`;
      label.style.transform = 'translate(-50%, -50%)';
    }

    this.updateWedgeSelection();
  }

  private getWedgeBackground(selected: boolean): string {
    const activeColor = selected ? 'rgba(255, 200, 100, 0.4)' : 'rgba(255, 255, 255, 0.05)';
    return `conic-gradient(
      transparent 0deg,
      transparent ${WEDGE_ANGLE * 180 / Math.PI - 5}deg,
      ${activeColor} ${WEDGE_ANGLE * 180 / Math.PI - 5}deg,
      ${activeColor} ${WEDGE_ANGLE * 180 / Math.PI}deg,
      transparent ${WEDGE_ANGLE * 180 / Math.PI}deg
    )`;
  }

  /**
   * Update visual wedge selection
   */
  private updateWedgeSelection(): void {
    for (let i = 0; i < 3; i++) {
      const wedge = this.wedgeElements[i];
      wedge.style.background = this.getWedgeBackground(i === this.selectedWedge);
    }
  }

  /**
   * Execute action based on wedge selection
   * Wedge 0: Gather, Wedge 1: Inspect, Wedge 2: Cancel
   */
  private executeWedgeAction(wedge: number): void {
    if (!this.gestureTree) return;

    switch (wedge) {
      case 0: // Gather
        if (this.onGather) this.onGather(this.gestureTree);
        break;
      case 1: // Inspect
        if (this.onInspect) this.onInspect(this.gestureTree);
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
    this.gestureTree = null;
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
  setOnGather(callback: (tree: TreeNode) => void): void {
    this.onGather = callback;
  }

  /**
   * Set callback for inspect action
   */
  setOnInspect(callback: (tree: TreeNode) => void): void {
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

/**
 * RadialMenu - A circular radial menu for tree actions
 * DOM overlay that appears when a tree is selected
 */

import * as THREE from 'three';
import { TreeNode } from '../game/resources/tree';
import { audio } from '../audio/audio';

export class RadialMenu {
  private container: HTMLElement;
  private menu: HTMLElement;
  private camera: THREE.Camera;
  private canvas: HTMLCanvasElement;
  private currentTree: TreeNode | null = null;
  private onGather?: (tree: TreeNode) => void;
  private onInspect?: (tree: TreeNode) => void;
  private onClose?: () => void;
  private buttons: Map<string, HTMLElement> = new Map();

  constructor(camera: THREE.Camera, canvas: HTMLCanvasElement) {
    this.camera = camera;
    this.canvas = canvas;
    this.container = this.createContainer();
    this.menu = this.createMenu();
    
    // Add click outside listener
    document.addEventListener('pointerdown', this.handleOutsideClick.bind(this));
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
      width: 120px;
      height: 120px;
      border-radius: 50%;
      background: rgba(30, 30, 30, 0.85);
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      opacity: 0;
      transform: scale(0.8);
      transition: opacity 0.2s ease-out, transform 0.2s ease-out;
      pointer-events: auto;
    `;

    // Gather button (top)
    const gatherBtn = this.createButton('🪵', 'gather', 'Gather Wood');
    gatherBtn.style.cssText += `
      position: absolute;
      top: 5px;
    `;
    this.buttons.set('gather', gatherBtn);

    // Inspect button (bottom)
    const inspectBtn = this.createButton('ℹ️', 'inspect', 'Inspect');
    inspectBtn.style.cssText += `
      position: absolute;
      bottom: 5px;
    `;
    this.buttons.set('inspect', inspectBtn);

    // Close button (right side)
    const closeBtn = this.createButton('✖', 'close', 'Close Menu');
    closeBtn.style.cssText += `
      position: absolute;
      right: 5px;
      top: 50%;
      transform: translateY(-50%);
    `;
    this.buttons.set('close', closeBtn);

    menu.appendChild(gatherBtn);
    menu.appendChild(inspectBtn);
    menu.appendChild(closeBtn);

    this.container.appendChild(menu);
    return menu;
  }

  private createButton(icon: string, action: string, title: string): HTMLElement {
    const btn = document.createElement('button');
    btn.innerHTML = icon;
    btn.title = title;
    btn.style.cssText = `
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border: 2px solid rgba(255, 255, 255, 0.2);
      background: rgba(255, 255, 255, 0.1);
      color: white;
      font-size: 18px;
      cursor: pointer;
      transition: all 0.15s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      user-select: none;
    `;

    btn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      audio.playTick(); // Play tick sound on button click
      this.handleAction(action);
    });

    btn.addEventListener('mouseenter', () => {
      audio.playTick(); // Play tick sound on hover
      btn.style.background = 'rgba(255, 255, 255, 0.25)';
      btn.style.transform = 'scale(1.1)';
    });

    btn.addEventListener('mouseleave', () => {
      btn.style.background = 'rgba(255, 255, 255, 0.1)';
      btn.style.transform = 'scale(1)';
    });

    return btn;
  }

  private handleAction(action: string): void {
    if (!this.currentTree) return;

    switch (action) {
      case 'gather':
        if (this.onGather) this.onGather(this.currentTree);
        this.hide();
        break;
      case 'inspect':
        if (this.onInspect) this.onInspect(this.currentTree);
        break;
      case 'close':
        this.hide();
        if (this.onClose) this.onClose();
        break;
    }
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
   * Set callback for close action
   */
  setOnClose(callback: () => void): void {
    this.onClose = callback;
  }

  /**
   * Show radial menu at tree's screen position
   */
  show(tree: TreeNode): void {
    this.currentTree = tree;
    audio.playMenuOpen(); // Play menu open sound
    const worldPos = tree.getWorldPosition();
    const screenPos = this.worldToScreen(worldPos);
    
    this.menu.style.left = `${screenPos.x}px`;
    this.menu.style.top = `${screenPos.y - 80}px`; // Position above tree
    this.menu.style.display = 'flex';
    
    // Trigger fade in
    requestAnimationFrame(() => {
      this.menu.style.opacity = '1';
      this.menu.style.transform = 'scale(1)';
    });
  }

  /**
   * Hide radial menu with animation
   */
  hide(): void {
    this.menu.style.opacity = '0';
    this.menu.style.transform = 'scale(0.8)';
    
    setTimeout(() => {
      this.menu.style.display = 'none';
      this.currentTree = null;
    }, 200);
  }

  /**
   * Toggle menu visibility
   */
  toggle(tree: TreeNode): void {
    if (this.menu.style.display === 'flex') {
      this.hide();
    } else {
      this.show(tree);
    }
  }

  /**
   * Check if menu is currently visible
   */
  isVisible(): boolean {
    return this.menu.style.display === 'flex';
  }

  /**
   * Handle clicks outside the menu to close it
   */
  private handleOutsideClick(event: PointerEvent): void {
    if (this.menu.style.display !== 'flex') return;
    if (this.menu.contains(event.target as Node)) return;
    
    this.hide();
    if (this.onClose) this.onClose();
  }

  /**
   * Convert world position to screen coordinates
   */
  private worldToScreen(worldPos: THREE.Vector3): { x: number; y: number } {
    const vector = worldPos.clone();
    vector.project(this.camera);

    const x = (vector.x * 0.5 + 0.5) * this.canvas.width;
    const y = (-(vector.y * 0.5) + 0.5) * this.canvas.height;

    return { x, y };
  }

  /**
   * Destroy the radial menu and clean up
   */
  destroy(): void {
    document.removeEventListener('pointerdown', this.handleOutsideClick.bind(this));
    this.menu.remove();
    this.container.remove();
  }
}

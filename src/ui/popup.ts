/**
 * PopupManager - Shows floating feedback popups for resource gathering
 */

import * as THREE from 'three';

export class PopupManager {
  private container: HTMLElement;

  constructor() {
    this.container = this.createContainer();
  }

  private createContainer(): HTMLElement {
    const container = document.createElement('div');
    container.id = 'popup-container';
    container.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 900;
      overflow: hidden;
    `;
    document.body.appendChild(container);
    return container;
  }

  /**
   * Shows a popup at screen coordinates
   */
  show(x: number, y: number, text: string): void {
    const popup = this.createPopup(text, x, y);
    this.container.appendChild(popup);

    // Start animation
    requestAnimationFrame(() => {
      popup.style.transform = 'translateY(-30px)';
      popup.style.opacity = '0';
    });

    // Remove after animation
    setTimeout(() => {
      popup.remove();
    }, 1000);
  }

  /**
   * Shows a popup at world position (projects 3D to 2D)
   */
  showAtWorldPosition(worldPos: THREE.Vector3, camera: THREE.Camera, text: string): void {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;

    // Project world position to screen coordinates
    const vector = worldPos.clone();
    vector.project(camera);

    const x = (vector.x * 0.5 + 0.5) * canvas.width;
    const y = (-(vector.y * 0.5) + 0.5) * canvas.height;

    this.show(x, y, text);
  }

  private createPopup(text: string, x: number, y: number): HTMLElement {
    const popup = document.createElement('div');
    popup.textContent = text;
    popup.style.cssText = `
      position: absolute;
      left: ${x}px;
      top: ${y}px;
      transform: translate(-50%, 0);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 20px;
      font-weight: 700;
      color: #4ade80;
      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
      user-select: none;
      pointer-events: none;
      transition: transform 0.8s ease-out, opacity 0.8s ease-out;
      opacity: 1;
    `;
    return popup;
  }

  /**
   * Shows "+1 Wood" popup at world position
   */
  showWoodGathered(worldPos: THREE.Vector3, camera: THREE.Camera): void {
    this.showAtWorldPosition(worldPos, camera, '+1 🪵');
  }

  /**
   * Shows "+1 Stone" popup at world position
   */
  showStoneGathered(worldPos: THREE.Vector3, camera: THREE.Camera): void {
    this.showAtWorldPosition(worldPos, camera, '+1 🪨');
  }

  destroy(): void {
    this.container.remove();
  }
}

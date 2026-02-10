/**
 * HUD - Heads-Up Display for resource counter
 */

import { Inventory } from '../game/inventory';

export class HUD {
  private element: HTMLElement;
  private woodCountElement: HTMLElement;
  private stoneCountElement: HTMLElement;
  private unsubscribe: (() => void) | null = null;

  constructor(private inventory: Inventory) {
    this.element = this.createHUDElement();
    this.woodCountElement = this.element.querySelector('#wood-count') as HTMLElement;
    this.stoneCountElement = this.element.querySelector('#stone-count') as HTMLElement;
    this.subscribeToInventory();
    this.updateDisplay();
  }

  private createHUDElement(): HTMLElement {
    const hud = document.createElement('div');
    hud.id = 'hud';
    hud.innerHTML = `
      <div class="resource">
        <span class="wood-icon">🪵</span>
        <span id="wood-count">0</span>
      </div>
      <div class="resource">
        <span class="stone-icon">🪨</span>
        <span id="stone-count">0</span>
      </div>
    `;
    document.body.appendChild(hud);
    return hud;
  }

  private subscribeToInventory(): void {
    this.unsubscribe = this.inventory.subscribe(() => {
      this.updateDisplay();
    });
  }

  private updateDisplay(): void {
    const woodCount = this.inventory.getWood();
    const stoneCount = this.inventory.getStone();
    this.woodCountElement.textContent = woodCount.toString();
    this.stoneCountElement.textContent = stoneCount.toString();
  }

  destroy(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
    this.element.remove();
  }
}

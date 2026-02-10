/**
 * HUD - Heads-Up Display for resource counter
 */

import { Inventory } from '../game/inventory';
import { Tribesman } from '../game/entities/tribesman';

export class HUD {
  private element: HTMLElement;
  private woodCountElement: HTMLElement;
  private stoneCountElement: HTMLElement;
  private tribesmanStatusElement: HTMLElement;
  private unsubscribe: (() => void) | null = null;
  private tribesman?: Tribesman;

  constructor(private inventory: Inventory, tribesman?: Tribesman) {
    this.tribesman = tribesman;
    this.element = this.createHUDElement();
    this.woodCountElement = this.element.querySelector('#wood-count') as HTMLElement;
    this.stoneCountElement = this.element.querySelector('#stone-count') as HTMLElement;
    this.tribesmanStatusElement = this.element.querySelector('#tribesman-status') as HTMLElement;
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
      <div id="tribesman-status" class="tribesman-status">Tribesman: Lumberjack OFF 🔴</div>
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

  /**
   * Update tribesman status every frame for immediate feedback
   */
  update(): void {
    if (this.tribesman) {
      const jobActive = this.tribesman.isJobActive();
      const status = jobActive ? 'ON 🟢' : 'OFF 🔴';
      this.tribesmanStatusElement.textContent = `Tribesman: Lumberjack ${status}`;
    }
  }

  destroy(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
    this.element.remove();
  }
}

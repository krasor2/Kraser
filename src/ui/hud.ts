/**
 * HUD - Heads-Up Display for resource counter
 */

import { Inventory } from '../game/inventory';
import { Tribesman } from '../game/entities/tribesman';
import { Stockpile } from '../game/entities/stockpile';

export class HUD {
  private element: HTMLElement;
  private woodCountElement: HTMLElement;
  private stoneCountElement: HTMLElement;
  private tribesmanStatusElement: HTMLElement;
  private stockpileWoodElement: HTMLElement;
  private unsubscribe: (() => void) | null = null;
  private tribesman?: Tribesman;
  private stockpile?: Stockpile;

  constructor(private inventory: Inventory, tribesman?: Tribesman, stockpile?: Stockpile) {
    this.tribesman = tribesman;
    this.stockpile = stockpile;
    this.element = this.createHUDElement();
    this.woodCountElement = this.element.querySelector('#wood-count') as HTMLElement;
    this.stoneCountElement = this.element.querySelector('#stone-count') as HTMLElement;
    this.tribesmanStatusElement = this.element.querySelector('#tribesman-status') as HTMLElement;
    this.stockpileWoodElement = this.element.querySelector('#stockpile-wood') as HTMLElement;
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
      <div class="resource stockpile-resource">
        <span class="stockpile-icon">📦</span>
        <span id="stockpile-wood">0</span>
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

  /**
   * Update tribesman status every frame for immediate feedback
   */
  update(): void {
    if (this.tribesman) {
      const jobActive = this.tribesman.isJobActive();
      const status = jobActive ? 'ON 🟢' : 'OFF 🔴';
      this.tribesmanStatusElement.textContent = `Tribesman: Lumberjack ${status}`;
    }
    // Update stockpile wood count
    if (this.stockpile) {
      this.stockpileWoodElement.textContent = this.stockpile.getWood().toString();
    }
  }

  destroy(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
    this.element.remove();
  }
}

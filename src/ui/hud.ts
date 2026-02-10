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
  private minerStatusElement: HTMLElement;
  private stockpileWoodElement: HTMLElement;
  private stockpileStoneElement: HTMLElement;
  private unsubscribe: (() => void) | null = null;
  private tribesman?: Tribesman;
  private miner?: Tribesman;
  private stockpile?: Stockpile;

  constructor(private inventory: Inventory, tribesman?: Tribesman, miner?: Tribesman, stockpile?: Stockpile) {
    this.tribesman = tribesman;
    this.miner = miner;
    this.stockpile = stockpile;
    this.element = this.createHUDElement();
    this.woodCountElement = this.element.querySelector('#wood-count') as HTMLElement;
    this.stoneCountElement = this.element.querySelector('#stone-count') as HTMLElement;
    this.tribesmanStatusElement = this.element.querySelector('#tribesman-status') as HTMLElement;
    this.minerStatusElement = this.element.querySelector('#miner-status') as HTMLElement;
    this.stockpileWoodElement = this.element.querySelector('#stockpile-wood') as HTMLElement;
    this.stockpileStoneElement = this.element.querySelector('#stockpile-stone') as HTMLElement;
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
      <div id="tribesman-status" class="tribesman-status">Lumberjack: OFF 🔴</div>
      <div id="miner-status" class="miner-status">Miner: OFF 🔴</div>
      <div class="resource stockpile-resource">
        <span class="stockpile-icon">📦</span>
        Wood: <span id="stockpile-wood">0</span>
      </div>
      <div class="resource stockpile-resource">
        <span class="stockpile-icon">📦</span>
        Stone: <span id="stockpile-stone">0</span>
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
   * Update tribesman and miner status every frame for immediate feedback
   */
  update(): void {
    // Update Lumberjack status
    if (this.tribesman) {
      const jobActive = this.tribesman.isJobActive();
      const jobName = this.tribesman.getJobName();
      this.tribesmanStatusElement.textContent = `${jobName}: ${jobActive ? 'ON 🟢' : 'OFF 🔴'}`;
    }
    
    // Update Miner status
    if (this.miner) {
      const jobActive = this.miner.isJobActive();
      const jobName = this.miner.getJobName();
      this.minerStatusElement.textContent = `${jobName}: ${jobActive ? 'ON 🟢' : 'OFF 🔴'}`;
    }
    
    // Update stockpile counts using generic get()
    if (this.stockpile) {
      this.stockpileWoodElement.textContent = this.stockpile.get('wood').toString();
      this.stockpileStoneElement.textContent = this.stockpile.get('stone').toString();
    }
  }

  destroy(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
    this.element.remove();
  }
}

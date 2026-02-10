/**
 * Inventory System - Manages player resources
 */

export interface InventoryState {
  wood: number;
  stone: number;
}

export type InventoryCallback = (state: InventoryState) => void;

export class Inventory {
  private state: InventoryState = { wood: 0, stone: 0 };
  private callbacks: InventoryCallback[] = [];

  addWood(amount: number): void {
    this.state.wood += amount;
    this.notifyListeners();
  }

  addStone(amount: number): void {
    this.state.stone += amount;
    this.notifyListeners();
  }

  getWood(): number {
    return this.state.wood;
  }

  getStone(): number {
    return this.state.stone;
  }

  canAfford(wood: number, stone: number): boolean {
    return this.state.wood >= wood && this.state.stone >= stone;
  }

  spend(wood: number, stone: number): boolean {
    if (!this.canAfford(wood, stone)) return false;
    this.state.wood -= wood;
    this.state.stone -= stone;
    this.notifyListeners();
    return true;
  }

  getState(): InventoryState {
    return { ...this.state };
  }

  subscribe(callback: InventoryCallback): () => void {
    this.callbacks.push(callback);
    return () => {
      const index = this.callbacks.indexOf(callback);
      if (index > -1) {
        this.callbacks.splice(index, 1);
      }
    };
  }

  private notifyListeners(): void {
    const state = this.getState();
    this.callbacks.forEach((callback) => callback(state));
  }
}

// Singleton instance for global access
export const inventory = new Inventory();

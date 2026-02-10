/**
 * Inventory System - Manages player resources
 */

export interface InventoryState {
  wood: number;
}

export type InventoryCallback = (state: InventoryState) => void;

export class Inventory {
  private state: InventoryState = { wood: 0 };
  private callbacks: InventoryCallback[] = [];

  addWood(amount: number): void {
    this.state.wood += amount;
    this.notifyListeners();
  }

  getWood(): number {
    return this.state.wood;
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

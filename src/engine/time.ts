export class Time {
  private delta: number = 0;
  private lastTime: number = 0;

  constructor() {
    this.lastTime = performance.now();
  }

  update(): void {
    const now = performance.now();
    this.delta = (now - this.lastTime) / 1000;
    this.lastTime = now;
  }

  getDelta(): number {
    return this.delta;
  }

  getFPS(): number {
    return this.delta > 0 ? 1 / this.delta : 0;
  }
}

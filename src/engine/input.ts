export class Input {
  private keys: Map<string, boolean> = new Map();
  private prevKeys: Map<string, boolean> = new Map();
  private mouseWheel: number = 0;

  constructor() {
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
    window.addEventListener('wheel', (e) => this.onWheel(e));
  }

  private onKeyDown(e: KeyboardEvent): void {
    this.keys.set(e.code, true);
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keys.set(e.code, false);
  }

  private onWheel(e: WheelEvent): void {
    this.mouseWheel = e.deltaY;
  }

  isDown(code: string): boolean {
    return this.keys.get(code) ?? false;
  }

  isPressedJustNow(code: string): boolean {
    const isDown = this.keys.get(code) ?? false;
    const wasDown = this.prevKeys.get(code) ?? false;
    // Pure check: current is DOWN && previous was NOT DOWN = rising edge
    return isDown && !wasDown;
  }

  endFrame(): void {
    this.prevKeys.clear();
    this.keys.forEach((value, key) => this.prevKeys.set(key, value));
  }

  getMoveDirection(): { x: number; z: number } {
    let x = 0;
    let z = 0;

    if (this.isDown('KeyW') || this.isDown('ArrowUp')) z -= 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) z += 1;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;

    return { x, z };
  }

  getZoom(): number {
    return this.mouseWheel;
  }

  clearZoom(): void {
    this.mouseWheel = 0;
  }

  isResetPressed(): boolean {
    return this.isDown('KeyR');
  }
}

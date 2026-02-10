import { Time } from './time';

export class Loop {
  private time: Time;
  private isRunning: boolean = false;
  private onUpdate: (delta: number) => void = () => {};

  constructor() {
    this.time = new Time();
  }

  start(updateCallback: (delta: number) => void): void {
    this.onUpdate = updateCallback;
    this.isRunning = true;
    this.time.update();
    this.tick();
  }

  stop(): void {
    this.isRunning = false;
  }

  private tick(): void {
    if (!this.isRunning) return;

    this.time.update();
    this.onUpdate(this.time.getDelta());
    requestAnimationFrame(() => this.tick());
  }

  getTime(): Time {
    return this.time;
  }
}

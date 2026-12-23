// Life goes by steps of 100 ms, the picture by the screen's own rate: between the last two steps by alpha.
export const STEP_MS = 100;
const MAX_CATCH_UP = 5;

export class SimClock {
  speed = 1;
  private carry = 0;

  constructor(readonly world: { readonly time: number; step(): void }) {}

  /** 0..1: how far the picture is from the step before the last to the last */
  get alpha(): number {
    return this.carry / STEP_MS;
  }
  get renderTime(): number {
    return this.world.time + this.carry;
  }
  /** How many steps were made. */
  advance(seconds: number): number {
    if (!(seconds > 0)) return 0;
    this.carry += seconds * 1000 * this.speed;
    let steps = 0;
    while (this.carry >= STEP_MS && steps < MAX_CATCH_UP) {
      this.world.step();
      this.carry -= STEP_MS;
      steps++;
    }
    // far behind (a hidden tab): what is over is dropped, life does not catch up with a jerk
    if (this.carry >= STEP_MS) this.carry = STEP_MS * 0.999;
    return steps;
  }
}

import type { Move } from "./moves";
import { createStepper, type StepCmd } from "./stepper";

/** What the controller drives: the 3D player (or a fake in tests). */
export type View = { show(cmd: StepCmd): void; resetView(): void };

export type CaseController = {
  index(): number;
  /** introMs: wait this long first (e.g. while "Điệu lắc tay, 3 lần" is spoken). */
  next(opts?: { introMs?: number }): void;
  prev(): void;
  reset(): void;
  /** Jump to move n (1-based) and replay it; 0 = start. */
  jumpTo(n: number): void;
  /** Play up to move `to` (default: all); from `to` or beyond it starts again at 0. */
  playAll(opts?: { introMs?: number; to?: number }): Promise<void>;
  /** A move is animating right now. */
  busy(): boolean;
  onIndex(cb: (i: number, animated: Move | null) => void): void;
  destroy(): void;
};

/** The 3D player's tempoScale; move timings and busy() follow it. */
export const TEMPO = 1; // timeline at tempo 1: quarter/half turn 1000 ms, double turn 1500 ms (cubing defaults)
export const moveMs = (m: Move) => (m.amount === 2 ? 1500 : 1000) / TEMPO;
const GAP_MS = 250;

/**
 * Every user action bumps `run`, which cancels any pending intro or running playAll.
 * Commands are absolute (setup prefix + at most one animated move), so state never drifts.
 */
export function createCaseController(moves: Move[], view: View): CaseController {
  const stepper = createStepper(moves);
  const listeners: ((i: number, m: Move | null) => void)[] = [];
  let run = 0;
  let dead = false;
  let busyUntil = 0;

  const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  const alive = (my: number) => !dead && my === run;

  const show = (cmd: StepCmd) => {
    if (dead) return;
    view.resetView();
    view.show(cmd);
    const animated = cmd.animate ? moves[stepper.index() - 1] : null;
    busyUntil = animated ? Date.now() + moveMs(animated) : 0;
    for (const l of listeners) l(stepper.index(), animated);
  };

  const now = (fn: () => StepCmd | null) => {
    run++;
    const cmd = fn();
    if (cmd) show(cmd);
  };

  return {
    index: () => stepper.index(),
    next(opts) {
      const my = ++run;
      if (!opts?.introMs) {
        const cmd = stepper.next();
        if (cmd) show(cmd);
        return;
      }
      void sleep(opts.introMs).then(() => {
        if (!alive(my)) return;
        const cmd = stepper.next();
        if (cmd) show(cmd);
      });
    },
    prev: () => now(() => stepper.prev()),
    reset: () => now(() => stepper.reset()),
    jumpTo: (n) => now(() => stepper.jumpTo(n)),
    async playAll(opts) {
      const my = ++run;
      if (opts?.introMs) {
        await sleep(opts.introMs);
        if (!alive(my)) return;
      }
      const to = Math.min(opts?.to ?? moves.length, moves.length);
      if (stepper.index() >= to) show(stepper.reset());
      while (stepper.index() < to && alive(my)) {
        const m = moves[stepper.index()];
        show(stepper.next()!);
        await sleep(moveMs(m) + GAP_MS);
      }
    },
    busy: () => Date.now() < busyUntil,
    onIndex: (cb) => void listeners.push(cb),
    destroy() {
      dead = true;
      run++;
      listeners.length = 0;
    },
  };
}

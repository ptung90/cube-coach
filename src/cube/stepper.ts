import type { Move } from "./moves";

/** What the player should show: static state after `setupMoves`, then optionally animate one move. */
export type StepCmd = { setupMoves: string; animate: string | null };

export type Stepper = {
  index(): number;
  canNext(): boolean;
  canPrev(): boolean;
  next(): StepCmd | null;
  prev(): StepCmd | null;
  reset(): StepCmd;
  /** Show move n (1-based) being made again: state before it, then animate it. 0 = start. */
  jumpTo(n: number): StepCmd | null;
};

export function createStepper(moves: Move[]): Stepper {
  let i = 0;
  const prefix = (n: number) => moves.slice(0, n).map((m) => m.text).join(" ");
  return {
    index: () => i,
    canNext: () => i < moves.length,
    canPrev: () => i > 0,
    next() {
      if (i >= moves.length) return null;
      const cmd = { setupMoves: prefix(i), animate: moves[i].text };
      i++;
      return cmd;
    },
    prev() {
      if (i <= 0) return null;
      i--;
      return { setupMoves: prefix(i), animate: null };
    },
    reset() {
      i = 0;
      return { setupMoves: "", animate: null };
    },
    jumpTo(n) {
      if (!Number.isInteger(n) || n < 0 || n > moves.length) return null;
      i = n;
      return n === 0 ? { setupMoves: "", animate: null } : { setupMoves: prefix(n - 1), animate: moves[n - 1].text };
    },
  };
}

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
  };
}

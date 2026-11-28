import { TwistyPlayer } from "cubing/twisty";
import { ORIENT } from "./orient";
import { buildMask, type Focus } from "./mask";
import { parseAlg, type Move } from "./moves";
import { createStepper, type StepCmd } from "./stepper";
import { VIEW } from "./thumb";

export type CasePlayer = {
  moves: Move[];
  index(): number;
  next(): void;
  prev(): void;
  reset(): void;
  playAll(): Promise<void>;
  stop(): void;
  resetView(): void;
  onIndex(cb: (i: number, animated: Move | null) => void): void;
  destroy(): void;
};

const TEMPO = 1; // 1 move = 1000 ms of timeline at tempo 1 (spike-notes §6)
const MOVE_MS = 1000 / TEMPO;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function mountCasePlayer(host: HTMLElement, opts: { setup: string; alg: string; focus: Focus }): CasePlayer {
  const moves = parseAlg(opts.alg);
  const stepper = createStepper(moves);
  const base = `${ORIENT} ${opts.setup}`.trim();
  const player = new TwistyPlayer({
    puzzle: "3x3x3",
    experimentalSetupAlg: base,
    alg: "",
    controlPanel: "none",
    background: "none",
    hintFacelets: "none",
    tempoScale: TEMPO,
    cameraLatitude: VIEW.latitude,
    cameraLongitude: VIEW.longitude,
    cameraLatitudeLimit: 50,
  } as ConstructorParameters<typeof TwistyPlayer>[0]);
  (player as unknown as { experimentalStickeringMaskOrbits: unknown }).experimentalStickeringMaskOrbits =
    buildMask(opts.focus);
  player.className = "case-cube";
  host.append(player);

  const listeners: ((i: number, m: Move | null) => void)[] = [];
  let run = 0; // incremented to cancel a running playAll
  let nudge = 0;

  const resetView = () => {
    // Re-assigning an equal value may be ignored after the user dragged; nudge it.
    nudge = nudge ? 0 : 0.001;
    player.cameraLatitude = VIEW.latitude + nudge;
    player.cameraLongitude = VIEW.longitude + nudge;
  };

  const show = (cmd: StepCmd) => {
    resetView();
    player.experimentalSetupAlg = `${base} ${cmd.setupMoves}`.trim();
    player.alg = cmd.animate ?? "";
    player.jumpToStart();
    if (cmd.animate) player.play();
    const animated = cmd.animate ? moves[stepper.index() - 1] : null;
    for (const l of listeners) l(stepper.index(), animated);
  };

  const step = (fn: () => StepCmd | null) => {
    run++;
    const cmd = fn();
    if (cmd) show(cmd);
  };

  return {
    moves,
    index: () => stepper.index(),
    next: () => step(() => stepper.next()),
    prev: () => step(() => stepper.prev()),
    reset: () => step(() => stepper.reset()),
    async playAll() {
      const my = ++run;
      if (!stepper.canNext()) show(stepper.reset());
      while (stepper.canNext() && my === run) {
        show(stepper.next()!);
        await sleep(MOVE_MS + 250);
      }
    },
    stop: () => void run++,
    resetView,
    onIndex: (cb) => void listeners.push(cb),
    destroy() {
      run++;
      player.remove();
    },
  };
}

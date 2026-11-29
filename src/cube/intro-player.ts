import { TwistyPlayer } from "cubing/twisty";
import { ORIENT } from "./orient";
import { buildMask, type Focus } from "./mask";
import { cubeScale, puzzleId, type CubeKind } from "./kind";
import { parseAlg, type Move } from "./moves";
import { moveMs } from "./controller";
import { VIEW } from "./thumb";

type IntroCmd = { setup: string; animate: string | null };

export type IntroDriver = {
  /** Animate one move from the current state and keep it. */
  turn(m: Move): void;
  /** Animate each move of `alg` in turn and keep them; resolves when done or cancelled. */
  play(alg: string): Promise<void>;
  /** Cancel and show the solved cube. */
  reset(): void;
  /** Moves applied so far, e.g. "R U". */
  done(): string;
  destroy(): void;
};

const GAP_MS = 250;

/**
 * Drives the "Làm quen" cube with absolute commands (everything done so far + one move
 * to animate). Every action bumps `run`, which cancels a running play().
 */
export function createIntroDriver(view: { show(cmd: IntroCmd): void }): IntroDriver {
  let moves: string[] = [];
  let run = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let wake: (() => void) | null = null;

  const cancelWait = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    wake?.();
    wake = null;
  };
  const wait = (ms: number) =>
    new Promise<void>((resolve) => {
      wake = resolve;
      timer = setTimeout(() => {
        timer = null;
        wake = null;
        resolve();
      }, ms);
    });

  const animate = (m: Move) => {
    view.show({ setup: moves.join(" "), animate: m.text });
    moves.push(m.text);
  };

  return {
    turn(m) {
      run++;
      cancelWait();
      animate(m);
    },
    async play(alg) {
      const token = ++run;
      cancelWait();
      for (const m of parseAlg(alg)) {
        if (token !== run) return;
        animate(m);
        await wait(moveMs(m) + GAP_MS);
      }
    },
    reset() {
      run++;
      cancelWait();
      moves = [];
      view.show({ setup: "", animate: null });
    },
    done: () => moves.join(" "),
    destroy() {
      run++;
      cancelWait();
    },
  };
}

export type IntroPlayer = IntroDriver & { setFocus(f: Focus): void; resetView(): void };

/** Big draggable cube for the "Làm quen" cards (no mirror, no move list). */
export function mountIntroPlayer(host: HTMLElement, focus: Focus, cube: CubeKind = "3x3"): IntroPlayer {
  const player = new TwistyPlayer({
    puzzle: puzzleId(cube),
    experimentalSetupAlg: ORIENT,
    alg: "",
    controlPanel: "none",
    background: "none",
    hintFacelets: "none",
    tempoScale: 1,
    cameraLatitude: VIEW.latitude,
    cameraLongitude: VIEW.longitude,
    cameraLatitudeLimit: 50,
    cameraDistance: 6 * cubeScale(cube), // cubing.js default distance, scaled per cube
  } as ConstructorParameters<typeof TwistyPlayer>[0]);
  const setFocus = (f: Focus) => {
    (player as unknown as { experimentalStickeringMaskOrbits: unknown }).experimentalStickeringMaskOrbits = buildMask(f, cube);
  };
  setFocus(focus);
  player.className = "case-cube";
  host.append(player);

  const driver = createIntroDriver({
    show(cmd) {
      player.experimentalSetupAlg = `${ORIENT} ${cmd.setup}`.trim();
      player.alg = cmd.animate ?? "";
      player.jumpToStart();
      if (cmd.animate) player.play();
    },
  });

  let nudge = 0;
  return {
    ...driver,
    setFocus,
    resetView() {
      // Re-assigning an equal value may be ignored after the user dragged; nudge it.
      nudge = nudge ? 0 : 0.001;
      player.cameraLatitude = VIEW.latitude + nudge;
      player.cameraLongitude = VIEW.longitude + nudge;
    },
    destroy() {
      driver.destroy();
      player.remove();
    },
  };
}

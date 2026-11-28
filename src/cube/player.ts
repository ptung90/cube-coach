import { TwistyPlayer } from "cubing/twisty";
import { ORIENT } from "./orient";
import { buildMask, type Focus } from "./mask";
import { parseAlg, type Move } from "./moves";
import { createCaseController, type CaseController } from "./controller";
import { VIEW } from "./thumb";

export type CasePlayer = CaseController & { moves: Move[]; resetView(): void; setMirror(on: boolean): void };

/** Mounts a large 3D cube in `host` and returns a controller that drives it. */
export function mountCasePlayer(host: HTMLElement, opts: { setup: string; alg: string; focus: Focus; mirror: boolean }): CasePlayer {
  const moves = parseAlg(opts.alg);
  const base = `${ORIENT} ${opts.setup}`.trim();
  const player = new TwistyPlayer({
    puzzle: "3x3x3",
    experimentalSetupAlg: base,
    alg: "",
    controlPanel: "none",
    background: "none",
    hintFacelets: "none",
    // Mirror: a second cube seen from behind shows the back, left and bottom faces.
    backView: opts.mirror ? "side-by-side" : "none",
    tempoScale: 1,
    cameraLatitude: VIEW.latitude,
    cameraLongitude: VIEW.longitude,
    cameraLatitudeLimit: 50,
  } as ConstructorParameters<typeof TwistyPlayer>[0]);
  (player as unknown as { experimentalStickeringMaskOrbits: unknown }).experimentalStickeringMaskOrbits =
    buildMask(opts.focus);
  player.className = "case-cube";
  host.append(player);

  let nudge = 0;
  const resetView = () => {
    // Re-assigning an equal value may be ignored after the user dragged; nudge it.
    nudge = nudge ? 0 : 0.001;
    player.cameraLatitude = VIEW.latitude + nudge;
    player.cameraLongitude = VIEW.longitude + nudge;
  };

  const controller = createCaseController(moves, {
    resetView,
    show(cmd) {
      player.experimentalSetupAlg = `${base} ${cmd.setupMoves}`.trim();
      player.alg = cmd.animate ?? "";
      player.jumpToStart();
      if (cmd.animate) player.play();
    },
  });

  return {
    ...controller,
    moves,
    resetView,
    setMirror(on) {
      player.backView = on ? "side-by-side" : "none";
    },
    destroy() {
      controller.destroy();
      player.remove();
    },
  };
}

import { TwistyPlayer } from "cubing/twisty";
import { ORIENT } from "./orient";
import { buildMask, type Focus } from "./mask";
import { parseAlg, type Move } from "./moves";
import { createCaseController, type CaseController } from "./controller";
import { VIEW } from "./thumb";
import { addMirrors } from "./mirrors";
import { cubeScale, puzzleId, type CubeKind } from "./kind";

/** cubing.js default camera distance, and the one used while mirrors are shown. */
const DEFAULT_DISTANCE = 6;
const MIRROR_DISTANCE = 8.5;

export type CasePlayer = CaseController & { moves: Move[]; resetView(): void; setMirror(on: boolean): void };

/** Mounts a large 3D cube in `host` and returns a controller that drives it. */
export function mountCasePlayer(host: HTMLElement, opts: { setup: string; alg: string; focus: Focus; mirror: boolean; cube?: CubeKind }): CasePlayer {
  const cube = opts.cube ?? "3x3";
  const moves = parseAlg(opts.alg);
  const base = `${ORIENT} ${opts.setup}`.trim();
  const player = new TwistyPlayer({
    puzzle: puzzleId(cube),
    experimentalSetupAlg: base,
    alg: "",
    controlPanel: "none",
    background: "none",
    hintFacelets: "none",
    // Mirror: a second cube seen from behind shows the back, left and bottom faces.
    backView: "none",
    tempoScale: 1,
    cameraLatitude: VIEW.latitude,
    cameraLongitude: VIEW.longitude,
    cameraLatitudeLimit: 50,
  } as ConstructorParameters<typeof TwistyPlayer>[0]);
  (player as unknown as { experimentalStickeringMaskOrbits: unknown }).experimentalStickeringMaskOrbits =
    buildMask(opts.focus, cube);
  player.className = "case-cube";
  host.append(player);

  // Mirrors: real reflecting walls behind, left of and below the cube.
  let removeMirrors: (() => void) | null = null;
  let mirrorWanted = opts.mirror;
  const applyMirror = async () => {
    // Step back a little so the mirrors fit in the view.
    player.cameraDistance = (mirrorWanted ? MIRROR_DISTANCE : DEFAULT_DISTANCE) * cubeScale(cube);
    if (mirrorWanted && !removeMirrors) {
      const remove = await addMirrors(player, cube);
      if (mirrorWanted && !removeMirrors) removeMirrors = remove;
      else remove();
    } else if (!mirrorWanted && removeMirrors) {
      removeMirrors();
      removeMirrors = null;
    }
  };
  void applyMirror();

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
      mirrorWanted = on;
      void applyMirror();
    },
    destroy() {
      controller.destroy();
      player.remove();
    },
  };
}

import { TwistyPlayer } from "cubing/twisty";
import { ORIENT } from "./orient";
import { buildMask, type Focus } from "./mask";
import { parseAlg, type Move } from "./moves";
import { createCaseController, TEMPO, type CaseController } from "./controller";
import { VIEW } from "./thumb";
import { addMirrors } from "./mirrors";
import { cubeScale, puzzleId, type CubeKind } from "./kind";
import { markedMask } from "./marks";
import { attachPicker, pieceAtSlot } from "./pick";
import { applyFromStart } from "./pattern";
import type { PieceRef } from "./pieces";
import type { StepCmd } from "./stepper";

/** cubing.js default camera distance, and the one used while mirrors are shown. */
const DEFAULT_DISTANCE = 6;
const MIRROR_DISTANCE = 8.5;

export type CasePlayer = CaseController & {
  moves: Move[];
  resetView(): void;
  setMirror(on: boolean): void;
  /** Dim every piece but these (none: the step's own look). */
  setMarks(marked: PieceRef[]): void;
  /** A tap on a piece of the cube (not a drag, not while a move is animating). */
  onPick(cb: (piece: Promise<PieceRef>) => void): void;
};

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
    // The same tempo the move timings (and busy) assume.
    tempoScale: TEMPO,
    cameraLatitude: VIEW.latitude,
    cameraLongitude: VIEW.longitude,
    cameraLatitudeLimit: 50,
  } as ConstructorParameters<typeof TwistyPlayer>[0]);
  const setMask = (mask: unknown) =>
    void ((player as unknown as { experimentalStickeringMaskOrbits: unknown }).experimentalStickeringMaskOrbits = mask);
  setMask(buildMask(opts.focus, cube));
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

  let shown: StepCmd = { setupMoves: "", animate: null };
  const controller = createCaseController(moves, {
    resetView,
    show(cmd) {
      shown = cmd;
      player.experimentalSetupAlg = `${base} ${cmd.setupMoves}`.trim();
      player.alg = cmd.animate ?? "";
      player.jumpToStart();
      if (cmd.animate) player.play();
    },
  });

  const pickers: ((piece: Promise<PieceRef>) => void)[] = [];
  let removePicker: (() => void) | null = null;
  let dead = false;
  // Reported at once (so the page keeps taps in order); the piece itself needs the cube's state.
  void attachPicker(player, cube, (hit) => {
    if (controller.busy()) return;
    const at = `${opts.setup} ${shown.setupMoves} ${shown.animate ?? ""}`.trim();
    const piece = applyFromStart(at, cube).then((p) => pieceAtSlot(p, hit));
    for (const cb of pickers) cb(piece);
  })
    .then((remove) => (dead ? remove() : (removePicker = remove)))
    .catch((e) => console.warn("Tapping pieces is unavailable:", e));

  return {
    ...controller,
    moves,
    resetView,
    setMirror(on) {
      mirrorWanted = on;
      void applyMirror();
    },
    setMarks(marked) {
      setMask(markedMask(opts.focus, marked, cube));
    },
    onPick: (cb) => void pickers.push(cb),
    destroy() {
      dead = true;
      pickers.length = 0;
      removePicker?.();
      controller.destroy();
      player.remove();
    },
  };
}

import { TwistyPlayer } from "cubing/twisty";
import { ORIENT } from "./orient";
import { buildMask, type Focus } from "./mask";
import { cubeScale, puzzleId, type CubeKind } from "./kind";

/** Standard view: how the child holds the cube (front + right + top). */
export const VIEW = { latitude: 30, longitude: 30 };
/** Thumbnails look more from above so the top pattern is easy to recognise. */
const THUMB_VIEW = { latitude: 50, longitude: 30, distance: 5.2, latitudeLimit: 70 };

/** "bottom": look from below, to see the white face (it is held at the bottom). */
export type ThumbView = "top" | "bottom";

/** Small static cube showing `setup` with only the focus pieces coloured. */
export function createThumb(setup: string, focus: Focus, view: ThumbView = "top", cube: CubeKind = "3x3"): TwistyPlayer {
  const p = new TwistyPlayer({
    puzzle: puzzleId(cube),
    experimentalSetupAlg: `${ORIENT} ${setup}`.trim(),
    alg: "",
    controlPanel: "none",
    background: "none",
    hintFacelets: "none",
    experimentalDragInput: "none",
    cameraLatitude: view === "bottom" ? -THUMB_VIEW.latitude : THUMB_VIEW.latitude,
    cameraLongitude: THUMB_VIEW.longitude,
    cameraDistance: THUMB_VIEW.distance * cubeScale(cube),
    cameraLatitudeLimit: THUMB_VIEW.latitudeLimit,
  } as ConstructorParameters<typeof TwistyPlayer>[0]);
  (p as unknown as { experimentalStickeringMaskOrbits: unknown }).experimentalStickeringMaskOrbits = buildMask(focus, cube);
  p.className = "thumb-cube";
  return p;
}

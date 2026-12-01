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
/** "2d-ll": a flat top-down picture of the last layer with the side rows of all four sides (front at the bottom). */
export type ThumbStyle = "3d" | "2d-ll";

/** Small static cube showing `setup` with only the focus pieces coloured. */
export function createThumb(
  setup: string,
  focus: Focus,
  view: ThumbView = "top",
  cube: CubeKind = "3x3",
  style: ThumbStyle = "3d",
): TwistyPlayer {
  const common = {
    puzzle: puzzleId(cube),
    experimentalSetupAlg: `${ORIENT} ${setup}`.trim(),
    alg: "",
    controlPanel: "none",
    background: "none",
  };
  const p = new TwistyPlayer(
    (style === "2d-ll"
      ? { ...common, visualization: "experimental-2D-LL" }
      : {
          ...common,
          hintFacelets: "none",
          experimentalDragInput: "none",
          cameraLatitude: view === "bottom" ? -THUMB_VIEW.latitude : THUMB_VIEW.latitude,
          cameraLongitude: THUMB_VIEW.longitude,
          cameraDistance: THUMB_VIEW.distance * cubeScale(cube),
          cameraLatitudeLimit: THUMB_VIEW.latitudeLimit,
        }) as ConstructorParameters<typeof TwistyPlayer>[0],
  );
  // The app's own mask: cubing.js's "OLL"/"PLL" presets assume white on top and would dim the wrong pieces.
  (p as unknown as { experimentalStickeringMaskOrbits: unknown }).experimentalStickeringMaskOrbits = buildMask(focus, cube);
  p.className = style === "2d-ll" ? "thumb-cube thumb-2d" : "thumb-cube";
  return p;
}

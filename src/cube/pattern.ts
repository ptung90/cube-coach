import { cube2x2x2, cube3x3x3 } from "cubing/puzzles";
import type { KPattern, KPuzzle } from "cubing/kpuzzle";
import { ORIENT } from "./orient";
import { resolvePieces, type PieceSelector, type PieceRef } from "./pieces";
import type { CubeKind } from "./kind";

export type Goal =
  | { kind: "solved" | "permuted"; pieces: PieceSelector[]; allowAUF?: boolean }
  | { kind: "topOriented"; pieces: PieceSelector[] };

const kpuzzles: Partial<Record<CubeKind, Promise<KPuzzle>>> = {};
const getKPuzzle = (cube: CubeKind) =>
  (kpuzzles[cube] ??= cube === "2x2" ? cube2x2x2.kpuzzle() : cube3x3x3.kpuzzle());

const references: Partial<Record<CubeKind, Promise<KPattern>>> = {};
const getReference = (cube: CubeKind) => (references[cube] ??= applyFromStart("", cube));

/** The 2×2 model has only the corner orbit. */
const cubeOfPattern = (p: KPattern): CubeKind => ("EDGES" in p.patternData ? "3x3" : "2x2");

/** Solved cube, then ORIENT, then `alg`. */
export async function applyFromStart(alg: string, cube: CubeKind = "3x3"): Promise<KPattern> {
  const kp = await getKPuzzle(cube);
  return kp.defaultPattern().applyAlg(`${ORIENT} ${alg}`.trim());
}

export const TOP_POSITIONS = [0, 1, 2, 3]; // U-layer positions for EDGES and CORNERS

export function locate(p: KPattern, ref: PieceRef) {
  const d = p.patternData[ref.orbit];
  const pos = d.pieces.indexOf(ref.index);
  return { pos, ori: d.orientation[pos] };
}

function samePlace(p: KPattern, r: KPattern, refs: PieceRef[], withOrientation: boolean) {
  return refs.every((ref) => {
    const a = locate(p, ref);
    const b = locate(r, ref);
    return a.pos === b.pos && (!withOrientation || a.ori === b.ori);
  });
}

export async function meets(p: KPattern, goal: Goal): Promise<boolean> {
  const cube = cubeOfPattern(p);
  const refs = resolvePieces(goal.pieces, cube);
  if (goal.kind === "topOriented") {
    return refs.every((ref) => {
      const { pos, ori } = locate(p, ref);
      return ref.orbit !== "CENTERS" && TOP_POSITIONS.includes(pos) && ori === 0;
    });
  }
  const r = await getReference(cube);
  const withOri = goal.kind === "solved";
  const aufs = goal.allowAUF ? ["", "U", "U2", "U'"] : [""];
  return aufs.some((auf) => samePlace(auf ? p.applyAlg(auf) : p, r, refs, withOri));
}

import data3 from "./beginner-3x3.json";
import data2 from "./beginner-2x2.json";
import dataCfop2 from "./cfop2-3x3.json";
import type { Case, Layer, Lesson, Step } from "./types";
import type { CubeKind, Method } from "../cube/kind";
import { invertAlg, parseAlg, type Face } from "../cube/moves";

/** One course the app teaches: a cube and, for the 3×3, a method. */
export type Course = { cube: CubeKind; method: Method };
export const COURSES: readonly Course[] = [
  { cube: "3x3", method: "basic" },
  { cube: "3x3", method: "cfop2" },
  { cube: "2x2", method: "basic" },
];

const BASIC_3X3 = data3 as unknown as Lesson;
const LESSON_2X2 = data2 as unknown as Lesson;
/** Colour the dimmed pieces instead: CFOP learners follow the white pieces to check a formula. */
const undim = (layer: Layer): Layer => ({
  ...layer,
  steps: layer.steps.map((s) => {
    const { dim, ...focus } = s.focus;
    return { ...s, focus: { ...focus, regular: [...(dim ?? []), ...focus.regular] } };
  }),
});
/**
 * CFOP dễ reuses the beginner layers 1–2 (same ids, so the same ⭐ keys), with Tầng 2's white pieces
 * in colour rather than dimmed, then 2-look OLL and PLL.
 */
const CFOP2_3X3: Lesson = {
  method: "cfop2-3x3",
  layers: [BASIC_3X3.layers[0], undim(BASIC_3X3.layers[1]), ...(dataCfop2 as unknown as Pick<Lesson, "layers">).layers],
};

/** The lesson of a course; the 2×2 ignores the method. */
export const getLesson = (cube: CubeKind = "3x3", method: Method = "basic"): Lesson =>
  cube === "2x2" ? LESSON_2X2 : method === "cfop2" ? CFOP2_3X3 : BASIC_3X3;

/** Faces turned by any case formula, in the order R L U D F B. */
export function facesInLesson(cube: CubeKind = "3x3", method: Method = "basic"): Face[] {
  const used = new Set<string>(
    getLesson(cube, method).layers.flatMap((l) => l.steps.flatMap((s) => s.cases.flatMap((c) => parseAlg(c.alg).map((m) => m.face)))),
  );
  return (["R", "L", "U", "D", "F", "B"] as Face[]).filter((f) => used.has(f));
}
export const findLayer = (layerId: string, cube: CubeKind = "3x3", method: Method = "basic"): Layer | undefined =>
  getLesson(cube, method).layers.find((l) => l.id === layerId);
export const findStep = (layerId: string, stepId: string, cube: CubeKind = "3x3", method: Method = "basic"): Step | undefined =>
  findLayer(layerId, cube, method)?.steps.find((s) => s.id === stepId);
export const findCase = (
  layerId: string,
  stepId: string,
  caseId: string,
  cube: CubeKind = "3x3",
  method: Method = "basic",
): Case | undefined => findStep(layerId, stepId, cube, method)?.cases.find((c) => c.id === caseId);

export const caseSetup = (c: Case): string => c.setup ?? invertAlg(c.alg);
/** ⭐ key; 3×3 keys keep their original form, 2×2 keys are prefixed so the two never mix. */
export const caseKey = (layerId: string, stepId: string, caseId: string, cube: CubeKind = "3x3") =>
  `${cube === "2x2" ? "2x2/" : ""}${layerId}/${stepId}/${caseId}`;
export const caseKeysOfStep = (layer: Layer, step: Step, cube: CubeKind = "3x3"): string[] =>
  step.cases.map((c) => caseKey(layer.id, step.id, c.id, cube));
export const caseKeysOfLayer = (layer: Layer, cube: CubeKind = "3x3"): string[] =>
  layer.steps.flatMap((s) => caseKeysOfStep(layer, s, cube));

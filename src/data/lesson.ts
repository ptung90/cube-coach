import data3 from "./beginner-3x3.json";
import data2 from "./beginner-2x2.json";
import type { Case, Layer, Lesson, Step } from "./types";
import type { CubeKind } from "../cube/kind";
import { invertAlg, parseAlg, type Face } from "../cube/moves";

const LESSONS: Record<CubeKind, Lesson> = {
  "3x3": data3 as unknown as Lesson,
  "2x2": data2 as unknown as Lesson,
};

export const getLesson = (cube: CubeKind = "3x3"): Lesson => LESSONS[cube];

/** Faces turned by any case formula, in the order R L U D F B. */
export function facesInLesson(cube: CubeKind = "3x3"): Face[] {
  const used = new Set(
    getLesson(cube).layers.flatMap((l) => l.steps.flatMap((s) => s.cases.flatMap((c) => parseAlg(c.alg).map((m) => m.face)))),
  );
  return (["R", "L", "U", "D", "F", "B"] as Face[]).filter((f) => used.has(f));
}
export const findLayer = (layerId: string, cube: CubeKind = "3x3"): Layer | undefined =>
  getLesson(cube).layers.find((l) => l.id === layerId);
export const findStep = (layerId: string, stepId: string, cube: CubeKind = "3x3"): Step | undefined =>
  findLayer(layerId, cube)?.steps.find((s) => s.id === stepId);
export const findCase = (layerId: string, stepId: string, caseId: string, cube: CubeKind = "3x3"): Case | undefined =>
  findStep(layerId, stepId, cube)?.cases.find((c) => c.id === caseId);

export const caseSetup = (c: Case): string => c.setup ?? invertAlg(c.alg);
/** ⭐ key; 3×3 keys keep their original form, 2×2 keys are prefixed so the two never mix. */
export const caseKey = (layerId: string, stepId: string, caseId: string, cube: CubeKind = "3x3") =>
  `${cube === "2x2" ? "2x2/" : ""}${layerId}/${stepId}/${caseId}`;
export const caseKeysOfStep = (layer: Layer, step: Step, cube: CubeKind = "3x3"): string[] =>
  step.cases.map((c) => caseKey(layer.id, step.id, c.id, cube));
export const caseKeysOfLayer = (layer: Layer, cube: CubeKind = "3x3"): string[] =>
  layer.steps.flatMap((s) => caseKeysOfStep(layer, s, cube));

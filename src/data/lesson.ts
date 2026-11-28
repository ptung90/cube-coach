import data from "./beginner-3x3.json";
import type { Case, Layer, Lesson, Step } from "./types";
import { invertAlg, parseAlg, type Face } from "../cube/moves";

const lesson = data as unknown as Lesson;

export const getLesson = (): Lesson => lesson;

/** Faces turned by any case formula, in the order R L U D F B. */
export function facesInLesson(): Face[] {
  const used = new Set(lesson.layers.flatMap((l) => l.steps.flatMap((s) => s.cases.flatMap((c) => parseAlg(c.alg).map((m) => m.face)))));
  return (["R", "L", "U", "D", "F", "B"] as Face[]).filter((f) => used.has(f));
}
export const findLayer = (layerId: string): Layer | undefined => lesson.layers.find((l) => l.id === layerId);
export const findStep = (layerId: string, stepId: string): Step | undefined =>
  findLayer(layerId)?.steps.find((s) => s.id === stepId);
export const findCase = (layerId: string, stepId: string, caseId: string): Case | undefined =>
  findStep(layerId, stepId)?.cases.find((c) => c.id === caseId);

export const caseSetup = (c: Case): string => c.setup ?? invertAlg(c.alg);
export const caseKey = (layerId: string, stepId: string, caseId: string) => `${layerId}/${stepId}/${caseId}`;
export const caseKeysOfStep = (layer: Layer, step: Step): string[] => step.cases.map((c) => caseKey(layer.id, step.id, c.id));
export const caseKeysOfLayer = (layer: Layer): string[] => layer.steps.flatMap((s) => caseKeysOfStep(layer, s));

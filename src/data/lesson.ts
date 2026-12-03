import data3 from "./beginner-3x3.json";
import data2 from "./beginner-2x2.json";
import dataCfop2 from "./cfop2-3x3.json";
import dataCfop from "./cfop-3x3.json";
import type { Case, Layer, Lesson, Step } from "./types";
import type { CubeKind, Method } from "../cube/kind";
import { invertAlg, parseAlg, type Face } from "../cube/moves";

/** One course the app teaches: a cube and, for the 3×3, a method. */
export type Course = { cube: CubeKind; method: Method };
export const COURSES: readonly Course[] = [
  { cube: "3x3", method: "basic" },
  { cube: "3x3", method: "cfop2" },
  { cube: "3x3", method: "cfop" },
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

/** The standard (international) part of a "<standard> · <Vietnamese>" title. */
export const shortTitle = (title: string): string => title.split(" · ")[0];

/** Every case without its own hold takes its step's hold. */
const withStepHolds = (layers: Layer[]): Layer[] =>
  layers.map((l) => ({
    ...l,
    steps: l.steps.map((s) => ({ ...s, cases: s.cases.map((c) => ({ ...c, hold: c.hold ?? s.hold ?? "" })) })),
  }));

/** CFOP đủ's first layer: the beginner daisy and cross (same ids, so the same ⭐), with international names. */
const CROSS_TITLES: Record<string, string> = { daisy: "Daisy · Bông hoa", "white-cross": "Cross · Dấu cộng trắng" };
const crossLayer: Layer = {
  ...BASIC_3X3.layers[0],
  title: "Cross",
  subtitle: "Dấu thập",
  steps: BASIC_3X3.layers[0].steps.filter((s) => s.id in CROSS_TITLES).map((s) => ({ ...s, title: CROSS_TITLES[s.id] })),
};
/** CFOP đủ: the cross, then F2L, OLL and PLL in one look each. No voice: the picture is the hold. */
const CFOP_3X3: Lesson = {
  method: "cfop-3x3",
  layers: [crossLayer, ...withStepHolds((dataCfop as unknown as Pick<Lesson, "layers">).layers)],
};

const LESSONS_3X3: Record<Method, Lesson> = { basic: BASIC_3X3, cfop2: CFOP2_3X3, cfop: CFOP_3X3 };

/** The lesson of a course; the 2×2 ignores the method. */
export const getLesson = (cube: CubeKind = "3x3", method: Method = "basic"): Lesson =>
  cube === "2x2" ? LESSON_2X2 : LESSONS_3X3[method];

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

export type NextInCourse =
  | { kind: "case"; caseId: string; name: string }
  | { kind: "step"; layerId: string; stepId: string; title: string };

/**
 * What follows a case when drilling a course in order: the next case of the step, else the next step
 * of the layer, else the first step of the next layer, else nothing.
 */
export function nextInCourse(
  cube: CubeKind,
  method: Method,
  layerId: string,
  stepId: string,
  caseId: string,
): NextInCourse | null {
  const layers = getLesson(cube, method).layers;
  const li = layers.findIndex((l) => l.id === layerId);
  const steps = layers[li]?.steps ?? [];
  const si = steps.findIndex((s) => s.id === stepId);
  const cases = steps[si]?.cases ?? [];
  const ci = cases.findIndex((c) => c.id === caseId);
  if (ci < 0) return null;
  if (ci + 1 < cases.length) return { kind: "case", caseId: cases[ci + 1].id, name: cases[ci + 1].name };
  const toStep = (l: Layer, s: Step): NextInCourse => ({ kind: "step", layerId: l.id, stepId: s.id, title: s.title });
  if (si + 1 < steps.length) return toStep(layers[li], steps[si + 1]);
  const nextLayer = layers[li + 1];
  return nextLayer?.steps[0] ? toStep(nextLayer, nextLayer.steps[0]) : null;
}

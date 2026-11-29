import type { Lesson } from "./data/types";
import type { Store } from "./store";
import type { CubeKind } from "./cube/kind";
import { getLesson } from "./data/lesson";

/** `cube` is set only for the 2×2: 3×3 routes (and their hashes) stay exactly as before. */
type OnCube = { cube?: "2x2" };

export type Route =
  | { name: "children" }
  | { name: "debug" }
  | ({ name: "layers"; childId: string } & OnCube)
  | ({ name: "intro"; childId: string; card: number } & OnCube)
  | ({ name: "steps"; childId: string; layerId: string } & OnCube)
  | ({ name: "cases"; childId: string; layerId: string; stepId: string } & OnCube)
  | ({ name: "case"; childId: string; layerId: string; stepId: string; caseId: string } & OnCube);

/** Number of "Làm quen" cards of each cube. */
export const introCards = (cube: CubeKind): number => (cube === "2x2" ? 4 : 5);

export const cubeOf = (r: Route): CubeKind => ("cube" in r && r.cube === "2x2" ? "2x2" : "3x3");
/** Spread into a route literal: `{ name: "layers", childId, ...cubeField(cube) }`. */
export const cubeField = (cube: CubeKind): OnCube => (cube === "2x2" ? { cube: "2x2" } : {});

const enc = encodeURIComponent;

export function toHash(r: Route): string {
  if (r.name === "children") return "#/";
  if (r.name === "debug") return "#/debug";
  const base = `#/c/${enc(r.childId)}${cubeOf(r) === "2x2" ? "/2x2" : ""}`;
  switch (r.name) {
    case "layers": return base;
    case "intro": return `${base}/intro/${r.card}`;
    case "steps": return `${base}/l/${enc(r.layerId)}`;
    case "cases": return `${base}/l/${enc(r.layerId)}/s/${enc(r.stepId)}`;
    case "case": return `${base}/l/${enc(r.layerId)}/s/${enc(r.stepId)}/k/${enc(r.caseId)}`;
  }
}

const INTRO_RE = /^#\/c\/([^/]+)(\/2x2)?\/intro(?:\/([^/]*))?\/?$/;
const RE = /^#\/c\/([^/]+)(\/2x2)?(?:\/l\/([^/]+)(?:\/s\/([^/]+)(?:\/k\/([^/]+))?)?)?$/;

export function parseHash(hash: string): Route {
  if (hash === "#/debug") return { name: "debug" };
  const intro = INTRO_RE.exec(hash);
  if (intro) {
    try {
      const childId = decodeURIComponent(intro[1]);
      return { name: "intro", childId, card: Number(intro[3] ?? ""), ...cubeField(intro[2] ? "2x2" : "3x3") };
    } catch {
      return { name: "children" };
    }
  }
  const m = RE.exec(hash);
  if (!m) return { name: "children" };
  const on = cubeField(m[2] ? "2x2" : "3x3");
  let parts: (string | undefined)[];
  try {
    parts = [m[1], m[3], m[4], m[5]].map((s) => (s === undefined ? s : decodeURIComponent(s)));
  } catch {
    return { name: "children" }; // malformed %-escape
  }
  const [childId, layerId, stepId, caseId] = parts;
  if (caseId) return { name: "case", childId: childId!, layerId: layerId!, stepId: stepId!, caseId, ...on };
  if (stepId) return { name: "cases", childId: childId!, layerId: layerId!, stepId, ...on };
  if (layerId) return { name: "steps", childId: childId!, layerId, ...on };
  return { name: "layers", childId: childId!, ...on };
}

/** Walk up to the nearest route whose ids all exist in the lesson of the route's cube. */
export function resolveRoute(r: Route, store: Store, lessonFor: (cube: CubeKind) => Lesson = getLesson): Route {
  if (r.name === "children" || r.name === "debug") return r;
  const { childId } = r;
  if (!store.listChildren().some((c) => c.id === childId)) return { name: "children" };
  if (r.name === "layers") return r;
  const cube = cubeOf(r);
  const on = cubeField(cube);
  if (r.name === "intro") {
    const ok = Number.isInteger(r.card) && r.card >= 1 && r.card <= introCards(cube);
    return ok ? r : { ...r, card: 1 };
  }
  const layer = lessonFor(cube).layers.find((l) => l.id === r.layerId);
  if (!layer) return { name: "layers", childId, ...on };
  if (r.name === "steps") return r;
  const step = layer.steps.find((s) => s.id === r.stepId);
  if (!step) return { name: "steps", childId, layerId: layer.id, ...on };
  if (r.name === "cases") return r;
  if (!step.cases.some((c) => c.id === r.caseId)) return { name: "cases", childId, layerId: layer.id, stepId: step.id, ...on };
  return r;
}

import type { Lesson } from "./data/types";
import type { Store } from "./store";

export type Route =
  | { name: "children" }
  | { name: "debug" }
  | { name: "layers"; childId: string }
  | { name: "intro"; childId: string; card: number }
  | { name: "steps"; childId: string; layerId: string }
  | { name: "cases"; childId: string; layerId: string; stepId: string }
  | { name: "case"; childId: string; layerId: string; stepId: string; caseId: string };

/** Number of "Làm quen" cards. */
export const INTRO_CARDS = 5;

const enc = encodeURIComponent;

export function toHash(r: Route): string {
  switch (r.name) {
    case "children": return "#/";
    case "debug": return "#/debug";
    case "layers": return `#/c/${enc(r.childId)}`;
    case "intro": return `#/c/${enc(r.childId)}/intro/${r.card}`;
    case "steps": return `#/c/${enc(r.childId)}/l/${enc(r.layerId)}`;
    case "cases": return `#/c/${enc(r.childId)}/l/${enc(r.layerId)}/s/${enc(r.stepId)}`;
    case "case": return `#/c/${enc(r.childId)}/l/${enc(r.layerId)}/s/${enc(r.stepId)}/k/${enc(r.caseId)}`;
  }
}

const INTRO_RE = /^#\/c\/([^/]+)\/intro\/([^/]*)$/;
const RE = /^#\/c\/([^/]+)(?:\/l\/([^/]+)(?:\/s\/([^/]+)(?:\/k\/([^/]+))?)?)?$/;

export function parseHash(hash: string): Route {
  if (hash === "#/debug") return { name: "debug" };
  const intro = INTRO_RE.exec(hash);
  if (intro) {
    try {
      return { name: "intro", childId: decodeURIComponent(intro[1]), card: Number(intro[2]) };
    } catch {
      return { name: "children" };
    }
  }
  const m = RE.exec(hash);
  if (!m) return { name: "children" };
  let parts: (string | undefined)[];
  try {
    parts = m.slice(1).map((s) => (s === undefined ? s : decodeURIComponent(s)));
  } catch {
    return { name: "children" }; // malformed %-escape
  }
  const [childId, layerId, stepId, caseId] = parts;
  if (caseId) return { name: "case", childId: childId!, layerId: layerId!, stepId: stepId!, caseId };
  if (stepId) return { name: "cases", childId: childId!, layerId: layerId!, stepId };
  if (layerId) return { name: "steps", childId: childId!, layerId };
  return { name: "layers", childId: childId! };
}

/** Walk up to the nearest route whose ids all exist. */
export function resolveRoute(r: Route, store: Store, lesson: Lesson): Route {
  if (r.name === "children" || r.name === "debug") return r;
  const { childId } = r;
  if (!store.listChildren().some((c) => c.id === childId)) return { name: "children" };
  if (r.name === "layers") return r;
  if (r.name === "intro") {
    const ok = Number.isInteger(r.card) && r.card >= 1 && r.card <= INTRO_CARDS;
    return ok ? r : { ...r, card: 1 };
  }
  const layer = lesson.layers.find((l) => l.id === r.layerId);
  if (!layer) return { name: "layers", childId };
  if (r.name === "steps") return r;
  const step = layer.steps.find((s) => s.id === r.stepId);
  if (!step) return { name: "steps", childId, layerId: layer.id };
  if (r.name === "cases") return r;
  if (!step.cases.some((c) => c.id === r.caseId)) return { name: "cases", childId, layerId: layer.id, stepId: step.id };
  return r;
}

import { el, header, rightSide, findChild, type Deps } from "../ui";
import { findLayer, findStep, caseSetup, caseKey } from "../data/lesson";
import { createThumb } from "../cube/thumb";
import { youSay } from "../address";

/** {you} is filled with "con" or "bạn" depending on who is learning. */
export const SIDE_COLORS_NOTE = "Màu có thể khác — {you} xem mảnh này trùng màu tâm nào.";

export function renderCases(root: HTMLElement, deps: Deps, childId: string, layerId: string, stepId: string) {
  const layer = findLayer(layerId)!;
  const step = findStep(layerId, stepId)!;
  const child = findChild(deps, childId);
  const sideNote = youSay(SIDE_COLORS_NOTE, child);
  const back = () =>
    layer.steps.length === 1
      ? deps.navigate({ name: "layers", childId })
      : deps.navigate({ name: "steps", childId, layerId });

  const tiles = step.cases.map((c) =>
    el(
      "button",
      { class: "tile", onclick: () => deps.navigate({ name: "case", childId, layerId, stepId, caseId: c.id }) },
      createThumb(caseSetup(c), step.focus),
      el("span", { class: "tile-name" }, deps.store.isLearned(childId, caseKey(layerId, stepId, c.id)) ? `⭐ ${c.name}` : c.name),
    ),
  );
  root.replaceChildren(
    header(`${step.order}. ${step.title}`, back, rightSide(deps, childId)),
    el(
      "main",
      { class: "page" },
      el("p", { class: "hint" }, youSay("Khối của {you} giống hình nào? Chạm vào hình đó.", child)),
      step.sideColors ? el("p", { class: "hint side-colors" }, sideNote) : null,
      el("div", { class: "tiles" }, ...tiles),
    ),
  );
  deps.speech.speak(step.say + (step.sideColors ? " " + sideNote : ""));
}

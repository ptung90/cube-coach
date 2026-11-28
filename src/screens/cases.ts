import { el, header, rightSide, findChild, type Deps } from "../ui";
import { findLayer, findStep, caseSetup, caseKey } from "../data/lesson";
import { createThumb } from "../cube/thumb";
import type { Step } from "../data/types";
import { youSay } from "../address";
import { SIDE_COLORS_NOTE, stepIntro } from "../voice/phrases";

export { SIDE_COLORS_NOTE };

/** "🎯 Xong bước này": what the cube looks like once this step is done (not a choosable tile). */
function goalPicture(step: Step): HTMLElement {
  const g = step.goalShow;
  return el(
    "div",
    { class: "goal" },
    el("span", { class: "goal-label" }, "🎯 Xong bước này:"),
    createThumb(g.setup ?? "", g.focus, g.view),
  );
}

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
      goalPicture(step),
      el("div", { class: "tiles" }, ...tiles),
    ),
  );
  deps.speech.speak(stepIntro(step, child));
}

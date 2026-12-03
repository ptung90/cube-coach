import { el, header, rightSide, findChild, type Deps } from "../ui";
import { courseField } from "../router";
import { stepBar } from "./step-bar";
import type { CubeKind, Method } from "../cube/kind";
import { findLayer, findStep, caseSetup, caseKey } from "../data/lesson";
import { createThumb } from "../cube/thumb";
import type { Step } from "../data/types";
import { youSay } from "../address";
import { SIDE_COLORS_NOTE, stepSideNote, stepIntro } from "../voice/phrases";

export { SIDE_COLORS_NOTE };

/** "🎯 Xong bước này": what the cube looks like once this step is done (not a choosable tile). */
function goalPicture(step: Step, cube: CubeKind): HTMLElement {
  const g = step.goalShow;
  return el(
    "div",
    { class: "goal" },
    el("span", { class: "goal-label" }, "🎯 Xong bước này:"),
    createThumb(g.setup ?? "", g.focus, g.view, cube),
  );
}

export function renderCases(
  root: HTMLElement,
  deps: Deps,
  childId: string,
  layerId: string,
  stepId: string,
  cube: CubeKind = "3x3",
  method: Method = "basic",
) {
  const on = courseField(cube, method);
  const layer = findLayer(layerId, cube, method)!;
  const step = findStep(layerId, stepId, cube, method)!;
  const child = findChild(deps, childId);
  const sideNote = youSay(stepSideNote(step, cube), child);
  const back = () =>
    layer.steps.length === 1
      ? deps.navigate({ name: "layers", childId, ...on })
      : deps.navigate({ name: "steps", childId, layerId, ...on });

  const tiles = step.cases.map((c) =>
    el(
      "button",
      { class: "tile", onclick: () => deps.navigate({ name: "case", childId, layerId, stepId, caseId: c.id, ...on }) },
      createThumb(caseSetup(c), step.focus, "top", cube, step.thumb ?? "3d"),
      el("span", { class: "tile-name" }, deps.store.isLearned(childId, caseKey(layerId, stepId, c.id, cube)) ? `⭐ ${c.name}` : c.name),
    ),
  );
  root.replaceChildren(
    header(`${step.order}. ${step.title}`, back, rightSide(deps, childId)),
    stepBar(deps, childId, cube, method, layerId, stepId),
    el(
      "main",
      { class: "page" },
      el("p", { class: "hint" }, youSay("Khối của {you} giống hình nào? Chạm vào hình đó.", child)),
      step.sideColors ? el("p", { class: "hint side-colors" }, sideNote) : null,
      goalPicture(step, cube),
      el("div", { class: "tiles" }, ...tiles),
    ),
  );
  deps.speech.speak(stepIntro(step, child, cube));
}

import { el, header, type Deps } from "../ui";
import { findLayer, findStep, caseSetup, caseKey } from "../data/lesson";
import { createThumb } from "../cube/thumb";

export const SIDE_COLORS_NOTE = "Màu có thể khác — con xem mảnh này trùng màu tâm nào.";

export function renderCases(root: HTMLElement, deps: Deps, childId: string, layerId: string, stepId: string) {
  const layer = findLayer(layerId)!;
  const step = findStep(layerId, stepId)!;
  const back = () =>
    layer.steps.length === 1
      ? deps.navigate({ name: "layers", childId })
      : deps.navigate({ name: "steps", childId, layerId });

  const tiles = step.cases.map((c) =>
    el("button", {
      class: "tile",
      onclick: () => deps.navigate({ name: "case", childId, layerId, stepId, caseId: c.id }),
    },
      createThumb(caseSetup(c), step.focus),
      el("span", { class: "tile-name" },
        deps.store.isLearned(childId, caseKey(layerId, stepId, c.id)) ? `⭐ ${c.name}` : c.name)),
  );
  root.replaceChildren(
    header(`${step.order}. ${step.title}`, back),
    el("main", { class: "page" },
      el("p", { class: "hint" }, "Khối của con giống hình nào? Chạm vào hình đó."),
      step.sideColors ? el("p", { class: "hint side-colors" }, SIDE_COLORS_NOTE) : null,
      el("div", { class: "tiles" }, ...tiles)),
  );
  deps.speech.speak(step.say + (step.sideColors ? " " + SIDE_COLORS_NOTE : ""));
}

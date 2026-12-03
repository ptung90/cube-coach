import { el, header, stars, rightSide, type Deps } from "../ui";
import { courseField } from "../router";
import { stepBar } from "./step-bar";
import type { CubeKind, Method } from "../cube/kind";
import { findLayer, caseKeysOfStep, caseSetup } from "../data/lesson";
import { createThumb } from "../cube/thumb";
import { layerIntro } from "../voice/phrases";

export function renderSteps(
  root: HTMLElement,
  deps: Deps,
  childId: string,
  layerId: string,
  cube: CubeKind = "3x3",
  method: Method = "basic",
) {
  const on = courseField(cube, method);
  const layer = findLayer(layerId, cube, method)!;
  const cards = layer.steps.map((step) => {
    const keys = caseKeysOfStep(layer, step, cube);
    return el("button", {
      class: "card step",
      onclick: () => deps.navigate({ name: "cases", childId, layerId, stepId: step.id, ...on }),
    },
      el("span", { class: "card-num" }, String(step.order)),
      // CFOP đủ groups (OLL shapes, PLL swaps) differ only by their cases: show the first one, not a solved cube.
      el("span", { class: "card-thumb" }, createThumb(method === "cfop" ? caseSetup(step.cases[0]) : "", step.focus, "top", cube, step.thumb ?? "3d")),
      el("span", { class: "card-text" }, el("strong", {}, step.title)),
      stars(deps.store.countLearned(childId, keys), keys.length));
  });
  root.replaceChildren(
    header(`${layer.title} · ${layer.subtitle}`, () => deps.navigate({ name: "layers", childId, ...on }), rightSide(deps, childId)),
    stepBar(deps, childId, cube, method, layerId),
    el("main", { class: "page" }, el("div", { class: "cards" }, ...cards)),
  );
  deps.speech.speak(layerIntro(layer));
}

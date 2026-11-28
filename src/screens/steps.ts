import { el, header, stars, rightSide, type Deps } from "../ui";
import { findLayer, caseKeysOfStep } from "../data/lesson";
import { createThumb } from "../cube/thumb";
import { layerIntro } from "../voice/phrases";

export function renderSteps(root: HTMLElement, deps: Deps, childId: string, layerId: string) {
  const layer = findLayer(layerId)!;
  const cards = layer.steps.map((step) => {
    const keys = caseKeysOfStep(layer, step);
    return el("button", {
      class: "card step",
      onclick: () => deps.navigate({ name: "cases", childId, layerId, stepId: step.id }),
    },
      el("span", { class: "card-num" }, String(step.order)),
      el("span", { class: "card-thumb" }, createThumb("", step.focus)),
      el("span", { class: "card-text" }, el("strong", {}, step.title)),
      stars(deps.store.countLearned(childId, keys), keys.length));
  });
  root.replaceChildren(
    header(`${layer.title} · ${layer.subtitle}`, () => deps.navigate({ name: "layers", childId }), rightSide(deps, childId)),
    el("main", { class: "page" }, el("div", { class: "cards" }, ...cards)),
  );
  deps.speech.speak(layerIntro(layer));
}

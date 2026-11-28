import { el, header, stars, rightSide, type Deps } from "../ui";
import { youSay } from "../address";
import { getLesson, caseKeysOfLayer } from "../data/lesson";

export function renderLayers(root: HTMLElement, deps: Deps, childId: string) {
  const child = deps.store.listChildren().find((c) => c.id === childId)!;
  const cards = getLesson().layers.map((layer) => {
    const keys = caseKeysOfLayer(layer);
    return el("button", {
      class: `card layer layer-${layer.order}`,
      onclick: () => {
        if (layer.steps.length === 1) {
          deps.navigate({ name: "cases", childId, layerId: layer.id, stepId: layer.steps[0].id });
        } else {
          deps.navigate({ name: "steps", childId, layerId: layer.id });
        }
      },
    },
      el("span", { class: "card-num" }, String(layer.order)),
      el("span", { class: "card-text" }, el("strong", {}, layer.title), el("small", {}, layer.subtitle)),
      stars(deps.store.countLearned(childId, keys), keys.length));
  });
  root.replaceChildren(
    header("Chọn tầng", () => deps.navigate({ name: "children" }), rightSide(deps, childId)),
    el("main", { class: "page" }, el("div", { class: "cards" }, ...cards)),
  );
  deps.speech.speak(youSay("Chào {name}. {You} học tầng nào?", child));
}

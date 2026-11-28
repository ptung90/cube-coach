import { el, header, stars, type Deps } from "../ui";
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
    header(`${child.avatar} ${child.name}`, () => deps.navigate({ name: "children" })),
    el("main", { class: "page" }, el("div", { class: "cards" }, ...cards)),
  );
  deps.speech.speak(`Chào ${child.name}. Con học tầng nào?`);
}

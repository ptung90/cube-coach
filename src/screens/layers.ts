import { el, header, stars, rightSide, type Deps } from "../ui";
import type { Route } from "../router";
import type { Store } from "../store";
import type { Layer } from "../data/types";
import { layersHello } from "../voice/phrases";
import { getLesson, caseKeysOfLayer } from "../data/lesson";

/** A one-step layer opens its cases directly; others open the step list. */
export function layerRoute(layer: Layer, childId: string): Route {
  return layer.steps.length === 1
    ? { name: "cases", childId, layerId: layer.id, stepId: layer.steps[0].id }
    : { name: "steps", childId, layerId: layer.id };
}

/** New learners (no ⭐ yet) get a pulsing "Làm quen" card so they know where to start. */
export function shouldHighlightIntro(store: Store, childId: string): boolean {
  return getLesson().layers.every((l) => store.countLearned(childId, caseKeysOfLayer(l)) === 0);
}

export function renderLayers(root: HTMLElement, deps: Deps, childId: string) {
  const child = deps.store.listChildren().find((c) => c.id === childId)!;
  const cards = getLesson().layers.map((layer) => {
    const keys = caseKeysOfLayer(layer);
    return el("button", {
      class: `card layer layer-${layer.order}`,
      onclick: () => deps.navigate(layerRoute(layer, childId)),
    },
      el("span", { class: "card-num" }, String(layer.order)),
      el("span", { class: "card-text" }, el("strong", {}, layer.title), el("small", {}, layer.subtitle)),
      stars(deps.store.countLearned(childId, keys), keys.length));
  });
  const introCard = el(
    "button",
    {
      class: `card layer layer-intro${shouldHighlightIntro(deps.store, childId) ? " pulse" : ""}`,
      onclick: () => deps.navigate({ name: "intro", childId, card: 1 }),
    },
    el("span", { class: "card-num" }, "👋"),
    el("span", { class: "card-text" }, el("strong", {}, "Làm quen"), el("small", {}, "Cho người mới")),
  );
  root.replaceChildren(
    header("Chọn tầng", () => deps.navigate({ name: "children" }), rightSide(deps, childId)),
    el("main", { class: "page" }, el("div", { class: "cards" }, introCard, ...cards)),
  );
  deps.speech.speak(layersHello(child));
}

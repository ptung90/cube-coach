import { el, header, stars, rightSide, type Deps } from "../ui";
import { cubeField, type Route } from "../router";
import type { Store } from "../store";
import type { Layer } from "../data/types";
import type { CubeKind } from "../cube/kind";
import { layersHello } from "../voice/phrases";
import { getLesson, caseKeysOfLayer } from "../data/lesson";

/** A one-step layer opens its cases directly; others open the step list. */
export function layerRoute(layer: Layer, childId: string, cube: CubeKind = "3x3"): Route {
  return layer.steps.length === 1
    ? { name: "cases", childId, layerId: layer.id, stepId: layer.steps[0].id, ...cubeField(cube) }
    : { name: "steps", childId, layerId: layer.id, ...cubeField(cube) };
}

/** New learners (no ⭐ yet on this cube) get a pulsing "Làm quen" card so they know where to start. */
export function shouldHighlightIntro(store: Store, childId: string, cube: CubeKind = "3x3"): boolean {
  return getLesson(cube).layers.every((l) => store.countLearned(childId, caseKeysOfLayer(l, cube)) === 0);
}

const CUBES: { cube: CubeKind; label: string }[] = [
  { cube: "3x3", label: "▦ 3×3" },
  { cube: "2x2", label: "▪ 2×2" },
];

/** Two big buttons to switch between the 3×3 and the 2×2 course. */
function cubeSwitch(deps: Deps, childId: string, current: CubeKind): HTMLElement {
  return el(
    "div",
    { class: "cube-switch", role: "group", ariaLabel: "Chọn khối" },
    ...CUBES.map(({ cube, label }) =>
      el(
        "button",
        {
          class: cube === current ? "on" : "",
          ariaPressed: String(cube === current),
          onclick: () => cube !== current && deps.navigate({ name: "layers", childId, ...cubeField(cube) }),
        },
        label,
      ),
    ),
  );
}

export function renderLayers(root: HTMLElement, deps: Deps, childId: string, cube: CubeKind = "3x3") {
  const child = deps.store.listChildren().find((c) => c.id === childId)!;
  deps.store.setLastCube(childId, cube);
  const cards = getLesson(cube).layers.map((layer) => {
    const keys = caseKeysOfLayer(layer, cube);
    return el("button", {
      class: `card layer layer-${layer.order}`,
      onclick: () => deps.navigate(layerRoute(layer, childId, cube)),
    },
      el("span", { class: "card-num" }, String(layer.order)),
      el("span", { class: "card-text" }, el("strong", {}, layer.title), el("small", {}, layer.subtitle)),
      stars(deps.store.countLearned(childId, keys), keys.length));
  });
  const introCard = el(
    "button",
    {
      class: `card layer layer-intro${shouldHighlightIntro(deps.store, childId, cube) ? " pulse" : ""}`,
      onclick: () => deps.navigate({ name: "intro", childId, card: 1, ...cubeField(cube) }),
    },
    el("span", { class: "card-num" }, "👋"),
    el("span", { class: "card-text" }, el("strong", {}, "Làm quen"), el("small", {}, "Cho người mới")),
  );
  root.replaceChildren(
    header("Chọn tầng", () => deps.navigate({ name: "children" }), rightSide(deps, childId)),
    el("main", { class: "page" }, cubeSwitch(deps, childId, cube), el("div", { class: "cards" }, introCard, ...cards)),
  );
  deps.speech.speak(layersHello(child));
}

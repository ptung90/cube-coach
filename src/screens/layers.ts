import { el, header, stars, rightSide, type Deps } from "../ui";
import { courseField, type Route } from "../router";
import type { Store } from "../store";
import type { Layer } from "../data/types";
import type { CubeKind, Method } from "../cube/kind";
import { layersHello } from "../voice/phrases";
import { getLesson, caseKeysOfLayer } from "../data/lesson";

/** A one-step layer opens its cases directly; others open the step list. */
export function layerRoute(layer: Layer, childId: string, cube: CubeKind = "3x3", method: Method = "basic"): Route {
  const on = courseField(cube, method);
  return layer.steps.length === 1
    ? { name: "cases", childId, layerId: layer.id, stepId: layer.steps[0].id, ...on }
    : { name: "steps", childId, layerId: layer.id, ...on };
}

/** New learners (no ⭐ yet on this cube) get a pulsing "Làm quen" card so they know where to start. */
export function shouldHighlightIntro(store: Store, childId: string, cube: CubeKind = "3x3", method: Method = "basic"): boolean {
  return getLesson(cube, method).layers.every((l) => store.countLearned(childId, caseKeysOfLayer(l, cube)) === 0);
}

const CUBES: { cube: CubeKind; label: string }[] = [
  { cube: "3x3", label: "▦ 3×3" },
  { cube: "2x2", label: "▪ 2×2" },
];

/** Two big buttons to switch between the 3×3 and the 2×2 course; the 3×3 opens the method used last. */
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
          onclick: () =>
            cube !== current && deps.navigate({ name: "layers", childId, ...courseField(cube, deps.store.lastMethod(childId)) }),
        },
        label,
      ),
    ),
  );
}

const METHODS: { method: Method; label: string }[] = [
  { method: "basic", label: "Cơ bản" },
  { method: "cfop2", label: "CFOP dễ" },
  { method: "cfop", label: "CFOP đủ" },
];

/** Under the cube switch, on the 3×3 only: which way to solve it. */
function methodSwitch(deps: Deps, childId: string, current: Method): HTMLElement {
  return el(
    "div",
    { class: "method-switch", role: "group", ariaLabel: "Chọn cách giải" },
    ...METHODS.map(({ method, label }) =>
      el(
        "button",
        {
          class: method === current ? "on" : "",
          ariaPressed: String(method === current),
          onclick: () => method !== current && deps.navigate({ name: "layers", childId, ...courseField("3x3", method) }),
        },
        label,
      ),
    ),
  );
}

export function renderLayers(root: HTMLElement, deps: Deps, childId: string, cube: CubeKind = "3x3", method: Method = "basic") {
  const child = deps.store.listChildren().find((c) => c.id === childId)!;
  deps.store.setLastCube(childId, cube);
  if (cube === "3x3") deps.store.setLastMethod(childId, method);
  const cards = getLesson(cube, method).layers.map((layer) => {
    const keys = caseKeysOfLayer(layer, cube);
    return el("button", {
      class: `card layer layer-${layer.order}`,
      onclick: () => deps.navigate(layerRoute(layer, childId, cube, method)),
    },
      el("span", { class: "card-num" }, String(layer.order)),
      el("span", { class: "card-text" }, el("strong", {}, layer.title), el("small", {}, layer.subtitle)),
      stars(deps.store.countLearned(childId, keys), keys.length));
  });
  const introCard = el(
    "button",
    {
      class: `card layer layer-intro${shouldHighlightIntro(deps.store, childId, cube, method) ? " pulse" : ""}`,
      onclick: () => deps.navigate({ name: "intro", childId, card: 1, ...courseField(cube, method) }),
    },
    el("span", { class: "card-num" }, "👋"),
    el("span", { class: "card-text" }, el("strong", {}, "Làm quen"), el("small", {}, "Cho người mới")),
  );
  root.replaceChildren(
    header("Chọn tầng", () => deps.navigate({ name: "children" }), rightSide(deps, childId)),
    el(
      "main",
      { class: "page" },
      cubeSwitch(deps, childId, cube),
      cube === "3x3" ? methodSwitch(deps, childId, method) : null,
      el("div", { class: "cards" }, introCard, ...cards),
    ),
  );
  deps.speech.speak(layersHello(child));
}

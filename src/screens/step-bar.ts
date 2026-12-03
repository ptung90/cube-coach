import { el, type Deps } from "../ui";
import { courseField } from "../router";
import { getLesson, shortTitle } from "../data/lesson";
import type { CubeKind, Method } from "../cube/kind";
import type { Layer } from "../data/types";

/**
 * Two rows under the header: the course's layers, then the steps of one layer.
 * A layer chip only switches the second row; a step chip opens that step's cases.
 */
export function stepBar(
  deps: Deps,
  childId: string,
  cube: CubeKind,
  method: Method,
  layerId: string,
  stepId?: string,
): HTMLElement {
  const layers = getLesson(cube, method).layers;
  // CFOP đủ titles are "<standard> · <Vietnamese>": chips show the standard part to stay short.
  const label = (title: string) => (method === "cfop" ? shortTitle(title) : title);
  const layerRow = el("div", { class: "step-bar-layers" });
  const stepRow = el("div", { class: "step-bar-steps" });

  const layerChips = layers.map((layer) =>
    el("button", { onclick: () => show(layer) }, label(layer.title)),
  );
  layerRow.append(...layerChips);

  function show(layer: Layer) {
    layerChips.forEach((chip, i) => {
      const on = layers[i] === layer;
      chip.classList.toggle("on", on);
      chip.setAttribute("aria-pressed", String(on));
    });
    stepRow.replaceChildren(
      ...layer.steps.map((s) => {
        const here = layer.id === layerId && s.id === stepId;
        const chip = el(
          "button",
          {
            class: here ? "on" : "",
            onclick: () => deps.navigate({ name: "cases", childId, layerId: layer.id, stepId: s.id, ...courseField(cube, method) }),
          },
          label(s.title),
        );
        if (here) chip.setAttribute("aria-current", "step");
        return chip;
      }),
    );
  }
  show(layers.find((l) => l.id === layerId) ?? layers[0]);

  // Once on the page, bring the current step into view (the row scrolls sideways).
  setTimeout(() => {
    const current = stepRow.querySelector<HTMLElement>(".on");
    current?.scrollIntoView?.({ inline: "center", block: "nearest" });
  }, 0);

  return el("nav", { class: "step-bar", ariaLabel: "Các bước" }, layerRow, stepRow);
}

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

  /** Centre the current step in its row. Only the row scrolls: scrollIntoView would also scroll the page. */
  function centre() {
    const current = stepRow.querySelector<HTMLElement>(".on");
    if (!current) return;
    const row = stepRow.getBoundingClientRect();
    const chip = current.getBoundingClientRect();
    stepRow.scrollLeft = chip.left - row.left + stepRow.scrollLeft + chip.width / 2 - stepRow.clientWidth / 2;
  }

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
    // Another layer's row starts at its beginning; back on this page's layer, its step is centred again.
    stepRow.scrollLeft = 0;
    centre();
  }
  show(layers.find((l) => l.id === layerId) ?? layers[0]);

  // Once on the page (laid out), centre the current step.
  setTimeout(centre, 0);

  return el("nav", { class: "step-bar", ariaLabel: "Các bước" }, layerRow, stepRow);
}

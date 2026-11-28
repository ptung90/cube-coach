import { el, header, rightSide, type Cleanup, type Deps } from "../ui";

/** "Làm quen" card n (1..INTRO_CARDS). Filled in by the next task. */
export function renderIntro(root: HTMLElement, deps: Deps, childId: string, card: number): Cleanup {
  root.replaceChildren(
    header("Làm quen", () => deps.navigate({ name: "layers", childId }), rightSide(deps, childId)),
    el("main", { class: "page" }, el("p", { class: "hint" }, `Thẻ ${card}`)),
  );
}

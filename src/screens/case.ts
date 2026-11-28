import { el, header, type Cleanup, type Deps } from "../ui";
import { findCase } from "../data/lesson";

// Placeholder until Task 7.
export function renderCase(root: HTMLElement, deps: Deps, childId: string, layerId: string, stepId: string, caseId: string): Cleanup {
  const c = findCase(layerId, stepId, caseId)!;
  root.replaceChildren(header(c.name, () => deps.navigate({ name: "cases", childId, layerId, stepId })));
}

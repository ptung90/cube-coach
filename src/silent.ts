import type { Speech } from "./speech";
import type { Deps } from "./ui";
import type { Method } from "./cube/kind";

/** Speech for a course without recorded voice: it never plays and reports itself unavailable. */
export const SILENT_SPEECH: Speech = {
  available: async () => false,
  unlock() {},
  speak() {},
  cancel() {},
  setEnabled() {},
  isEnabled: () => false,
  diagnostics: () => ({ clips: 0, enabled: false }),
};

/** CFOP đủ has no voice (the picture is the hold): its screens get a silent speech. */
export const courseDeps = (deps: Deps, method: Method): Deps =>
  method === "cfop" ? { ...deps, speech: SILENT_SPEECH } : deps;

/** Hide the speaker buttons and the sound toggle on CFOP đủ screens. */
export function applyCourseUi(root: HTMLElement, method: Method): void {
  root.classList.toggle("silent", method === "cfop");
}

import "./styles.css";
import { defaultStore } from "./store";
import { defaultSpeech, applyVoiceUi } from "./speech";
import { parseHash, toHash, resolveRoute, cubeOf, methodOf, type Route } from "./router";
import type { Cleanup, Deps } from "./ui";
import { renderChildren } from "./screens/children";
import { renderLayers } from "./screens/layers";
import { renderSteps } from "./screens/steps";
import { renderCases } from "./screens/cases";
import { renderCase } from "./screens/case";
import { renderDebug } from "./screens/debug";
import { renderIntro } from "./screens/intro";
import { courseDeps, applyCourseUi } from "./silent";

const root = document.getElementById("app")!;
const store = defaultStore();
const speech = defaultSpeech();
speech.setEnabled(store.soundOn());

const deps: Deps = {
  store,
  speech,
  navigate: (r: Route) => {
    location.hash = toHash(r);
  },
};

// Safari only allows speech after a user gesture.
for (const type of ["click", "touchend"]) {
  window.addEventListener(type, () => speech.unlock(), { capture: true });
}

let cleanup: Cleanup;

function render() {
  if (typeof cleanup === "function") cleanup();
  cleanup = undefined;
  speech.cancel();
  const asked = parseHash(location.hash);
  const r = resolveRoute(asked, store);
  if (toHash(r) !== toHash(asked) && location.hash !== "") {
    history.replaceState(null, "", toHash(r));
  }
  const method = r.name === "children" || r.name === "debug" ? "basic" : methodOf(r);
  applyCourseUi(root, method);
  const d = courseDeps(deps, method);
  switch (r.name) {
    case "children": return renderChildren(root, deps);
    case "debug": return renderDebug(root, deps);
    case "layers": return renderLayers(root, d, r.childId, cubeOf(r), methodOf(r));
    case "intro": cleanup = renderIntro(root, d, r.childId, r.card, cubeOf(r), methodOf(r)); return;
    case "steps": return renderSteps(root, d, r.childId, r.layerId, cubeOf(r), methodOf(r));
    case "cases": return renderCases(root, d, r.childId, r.layerId, r.stepId, cubeOf(r), methodOf(r));
    case "case": cleanup = renderCase(root, d, r.childId, r.layerId, r.stepId, r.caseId, cubeOf(r), methodOf(r)); return;
  }
}

void speech.available().then((ok) => applyVoiceUi(document.body, ok));

window.addEventListener("hashchange", render);
render();

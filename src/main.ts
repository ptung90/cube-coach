import "./styles.css";
import { defaultStore } from "./store";
import { defaultSpeech, applyVoiceUi } from "./speech";
import { parseHash, toHash, resolveRoute, type Route } from "./router";
import { getLesson } from "./data/lesson";
import type { Cleanup, Deps } from "./ui";
import { renderChildren } from "./screens/children";
import { renderLayers } from "./screens/layers";
import { renderSteps } from "./screens/steps";
import { renderCases } from "./screens/cases";
import { renderCase } from "./screens/case";
import { renderDebug } from "./screens/debug";
import { renderIntro } from "./screens/intro";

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
  const r = resolveRoute(asked, store, getLesson());
  if (toHash(r) !== toHash(asked) && location.hash !== "") {
    history.replaceState(null, "", toHash(r));
  }
  switch (r.name) {
    case "children": return renderChildren(root, deps);
    case "debug": return renderDebug(root, deps);
    case "layers": return renderLayers(root, deps, r.childId);
    case "intro": cleanup = renderIntro(root, deps, r.childId, r.card); return;
    case "steps": return renderSteps(root, deps, r.childId, r.layerId);
    case "cases": return renderCases(root, deps, r.childId, r.layerId, r.stepId);
    case "case": cleanup = renderCase(root, deps, r.childId, r.layerId, r.stepId, r.caseId); return;
  }
}

void speech.available().then((ok) => applyVoiceUi(document.body, ok));

window.addEventListener("hashchange", render);
render();

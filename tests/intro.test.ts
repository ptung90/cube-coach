import { createStore } from "../src/store";
import { getLesson, caseKeysOfLayer } from "../src/data/lesson";
import { shouldHighlightIntro, layerRoute } from "../src/screens/layers";

test("the Làm quen card stands out for a new person, not once they have a star", () => {
  const store = createStore(null);
  const id = store.addChild("Bin", "🐯").id;
  expect(shouldHighlightIntro(store, id)).toBe(true);
  store.toggleLearned(id, caseKeysOfLayer(getLesson().layers[2])[0]);
  expect(shouldHighlightIntro(store, id)).toBe(false);
});

test("a one-step layer opens its cases, others open the step list", () => {
  const [l1, l2] = getLesson().layers;
  expect(layerRoute(l1, "a1")).toEqual({ name: "steps", childId: "a1", layerId: "layer-1" });
  expect(layerRoute(l2, "a1")).toEqual({ name: "cases", childId: "a1", layerId: "layer-2", stepId: "middle-edges" });
});

import { parseHash, toHash, resolveRoute, type Route } from "../src/router";
import { createStore } from "../src/store";
import { getLesson } from "../src/data/lesson";

const routes: Route[] = [
  { name: "children" },
  { name: "layers", childId: "a1" },
  { name: "steps", childId: "a1", layerId: "layer-3" },
  { name: "cases", childId: "a1", layerId: "layer-3", stepId: "yellow-cross" },
  { name: "case", childId: "a1", layerId: "layer-3", stepId: "yellow-cross", caseId: "L" },
];

test("toHash and parseHash round-trip", () => {
  for (const r of routes) expect(parseHash(toHash(r))).toEqual(r);
  expect(toHash(routes[4])).toBe("#/c/a1/l/layer-3/s/yellow-cross/k/L");
});

test("unknown or empty hash goes to children", () => {
  expect(parseHash("#/xyz")).toEqual({ name: "children" });
  expect(parseHash("")).toEqual({ name: "children" });
});

describe("resolveRoute falls back to the nearest valid parent", () => {
  const store = createStore(null);
  const child = store.addChild("Bin", "🐯");
  const lesson = getLesson();
  const id = child.id;

  test("missing child → children", () => {
    expect(resolveRoute({ name: "layers", childId: "gone" }, store, lesson)).toEqual({ name: "children" });
    expect(resolveRoute({ ...routes[4], childId: "gone" } as Route, store, lesson)).toEqual({ name: "children" });
  });
  test("missing layer → layers", () => {
    expect(resolveRoute({ name: "steps", childId: id, layerId: "nope" }, store, lesson)).toEqual({ name: "layers", childId: id });
  });
  test("missing step → steps", () => {
    expect(resolveRoute({ name: "cases", childId: id, layerId: "layer-3", stepId: "nope" }, store, lesson))
      .toEqual({ name: "steps", childId: id, layerId: "layer-3" });
  });
  test("missing case → cases", () => {
    expect(resolveRoute({ name: "case", childId: id, layerId: "layer-3", stepId: "yellow-cross", caseId: "nope" }, store, lesson))
      .toEqual({ name: "cases", childId: id, layerId: "layer-3", stepId: "yellow-cross" });
  });
  test("valid route is unchanged", () => {
    const r: Route = { name: "case", childId: id, layerId: "layer-3", stepId: "yellow-cross", caseId: "L" };
    expect(resolveRoute(r, store, lesson)).toEqual(r);
  });
});

test("a malformed % sequence in the hash goes to children instead of throwing", () => {
  expect(parseHash("#/c/%E0")).toEqual({ name: "children" });
  expect(parseHash("#/c/a1/l/%ZZ")).toEqual({ name: "children" });
});

test("#/debug opens the voice check page", () => {
  expect(parseHash("#/debug")).toEqual({ name: "debug" });
  expect(toHash({ name: "debug" })).toBe("#/debug");
});

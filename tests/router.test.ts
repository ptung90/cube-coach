import { parseHash, toHash, resolveRoute, introCards, cubeOf, cubeField, courseField, methodOf, type Route } from "../src/router";
import { createStore } from "../src/store";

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
  const id = child.id;

  test("missing child → children", () => {
    expect(resolveRoute({ name: "layers", childId: "gone" }, store)).toEqual({ name: "children" });
    expect(resolveRoute({ ...routes[4], childId: "gone" } as Route, store)).toEqual({ name: "children" });
  });
  test("missing layer → layers", () => {
    expect(resolveRoute({ name: "steps", childId: id, layerId: "nope" }, store)).toEqual({ name: "layers", childId: id });
  });
  test("missing step → steps", () => {
    expect(resolveRoute({ name: "cases", childId: id, layerId: "layer-3", stepId: "nope" }, store))
      .toEqual({ name: "steps", childId: id, layerId: "layer-3" });
  });
  test("missing case → cases", () => {
    expect(resolveRoute({ name: "case", childId: id, layerId: "layer-3", stepId: "yellow-cross", caseId: "nope" }, store))
      .toEqual({ name: "cases", childId: id, layerId: "layer-3", stepId: "yellow-cross" });
  });
  test("valid route is unchanged", () => {
    const r: Route = { name: "case", childId: id, layerId: "layer-3", stepId: "yellow-cross", caseId: "L" };
    expect(resolveRoute(r, store)).toEqual(r);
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

describe("intro route", () => {
  const store = createStore(null);
  const id = store.addChild("Bin", "🐯").id;

  test("round-trips as #/c/<child>/intro/<n>", () => {
    const r: Route = { name: "intro", childId: "a1", card: 3 };
    expect(toHash(r)).toBe("#/c/a1/intro/3");
    expect(parseHash("#/c/a1/intro/3")).toEqual(r);
  });
  test("a card outside 1..5 or not a number opens card 1", () => {
    for (const card of [0, 6, -1]) {
      expect(resolveRoute({ name: "intro", childId: id, card }, store)).toEqual({ name: "intro", childId: id, card: 1 });
    }
    expect(resolveRoute(parseHash(`#/c/${id}/intro/abc`), store)).toEqual({ name: "intro", childId: id, card: 1 });
    expect(resolveRoute({ name: "intro", childId: id, card: introCards("3x3") }, store)).toEqual({ name: "intro", childId: id, card: 5 });
  });
  test("unknown person → children", () => {
    expect(resolveRoute({ name: "intro", childId: "gone", card: 2 }, store)).toEqual({ name: "children" });
  });
});

test("intro hash without a card number or with a trailing slash still opens the intro", () => {
  expect(parseHash("#/c/a1/intro")).toMatchObject({ name: "intro", childId: "a1" });
  expect(parseHash("#/c/a1/intro/")).toMatchObject({ name: "intro", childId: "a1" });
  expect(parseHash("#/c/a1/intro/2/")).toEqual({ name: "intro", childId: "a1", card: 2 });
});

describe("2x2 routes", () => {
  const two: [Route, string][] = [
    [{ name: "layers", childId: "a1", cube: "2x2" }, "#/c/a1/2x2"],
    [{ name: "intro", childId: "a1", card: 3, cube: "2x2" }, "#/c/a1/2x2/intro/3"],
    [{ name: "steps", childId: "a1", layerId: "layer-2", cube: "2x2" }, "#/c/a1/2x2/l/layer-2"],
    [{ name: "cases", childId: "a1", layerId: "layer-2", stepId: "yellow-corners-place", cube: "2x2" }, "#/c/a1/2x2/l/layer-2/s/yellow-corners-place"],
    [{ name: "case", childId: "a1", layerId: "layer-2", stepId: "yellow-corners-place", caseId: "one", cube: "2x2" }, "#/c/a1/2x2/l/layer-2/s/yellow-corners-place/k/one"],
  ];
  test.each(two)("%o ↔ %s", (r, h) => {
    expect(toHash(r)).toBe(h);
    expect(parseHash(h)).toEqual(r);
  });
  test("3x3 routes never carry a cube field", () => {
    for (const r of routes) expect("cube" in parseHash(toHash(r))).toBe(false);
  });
  test("cubeOf and cubeField", () => {
    expect(cubeOf({ name: "layers", childId: "a1" })).toBe("3x3");
    expect(cubeOf(two[0][0])).toBe("2x2");
    expect(cubeField("3x3")).toEqual({});
    expect(cubeField("2x2")).toEqual({ cube: "2x2" });
    expect(introCards("2x2")).toBe(4);
    expect(introCards("3x3")).toBe(5);
  });

  const store = createStore(null);
  const id = store.addChild("Bin", "🐯").id;
  test("2x2 intro has 4 cards: card 5 opens card 1 (3x3 keeps card 5)", () => {
    expect(resolveRoute({ name: "intro", childId: id, card: 5, cube: "2x2" }, store)).toEqual({ name: "intro", childId: id, card: 1, cube: "2x2" });
    expect(resolveRoute({ name: "intro", childId: id, card: 5 }, store)).toEqual({ name: "intro", childId: id, card: 5 });
  });
  test("ids are looked up in the 2x2 lesson and fall back within 2x2", () => {
    expect(resolveRoute(parseHash(`#/c/${id}/2x2/l/layer-3`), store)).toEqual({ name: "layers", childId: id, cube: "2x2" });
    expect(resolveRoute(parseHash(`#/c/${id}/2x2/l/layer-2/s/yellow-corners-place/k/nope`), store))
      .toEqual({ name: "cases", childId: id, layerId: "layer-2", stepId: "yellow-corners-place", cube: "2x2" });
    expect(resolveRoute(parseHash(`#/c/${id}/2x2/l/layer-1/s/daisy`), store)).toEqual({ name: "steps", childId: id, layerId: "layer-1", cube: "2x2" });
    const ok = parseHash(`#/c/${id}/2x2/l/layer-2/s/yellow-corners-twist/k/demo`);
    expect(resolveRoute(ok, store)).toEqual(ok);
  });
});

describe("cfop2 routes", () => {
  const cf: [Route, string][] = [
    [{ name: "layers", childId: "a1", method: "cfop2" }, "#/c/a1/cfop2"],
    [{ name: "intro", childId: "a1", card: 3, method: "cfop2" }, "#/c/a1/cfop2/intro/3"],
    [{ name: "steps", childId: "a1", layerId: "oll2", method: "cfop2" }, "#/c/a1/cfop2/l/oll2"],
    [{ name: "cases", childId: "a1", layerId: "oll2", stepId: "oll-corners", method: "cfop2" }, "#/c/a1/cfop2/l/oll2/s/oll-corners"],
    [{ name: "case", childId: "a1", layerId: "oll2", stepId: "oll-corners", caseId: "sune", method: "cfop2" }, "#/c/a1/cfop2/l/oll2/s/oll-corners/k/sune"],
  ];
  test.each(cf)("%o ↔ %s", (r, h) => {
    expect(toHash(r)).toBe(h);
    expect(parseHash(h)).toEqual(r);
    expect(methodOf(r)).toBe("cfop2");
    expect(cubeOf(r)).toBe("3x3");
  });
  test("old routes are basic and never carry a method field", () => {
    const old = [...routes, parseHash("#/c/a1/2x2/l/layer-2"), parseHash("#/c/a1/intro/2")];
    for (const r of old) {
      expect(methodOf(r)).toBe("basic");
      expect("method" in parseHash(toHash(r))).toBe(false);
    }
  });
  test("courseField", () => {
    expect(courseField("3x3")).toEqual({});
    expect(courseField("3x3", "basic")).toEqual({});
    expect(courseField("3x3", "cfop2")).toEqual({ method: "cfop2" });
    expect(courseField("2x2", "cfop2")).toEqual({ cube: "2x2" });
    expect(cubeField("2x2")).toEqual({ cube: "2x2" });
  });
  test("a hash with both 2x2 and cfop2 goes to children", () => {
    expect(parseHash("#/c/a1/cfop2/2x2")).toEqual({ name: "children" });
    expect(parseHash("#/c/a1/2x2/cfop2")).toEqual({ name: "children" });
  });

  const store = createStore(null);
  const id = store.addChild("Bin", "🐯").id;
  test("ids are looked up in the lesson of the route's method", () => {
    expect(resolveRoute(parseHash(`#/c/${id}/cfop2/l/layer-3`), store)).toEqual({ name: "layers", childId: id, method: "cfop2" });
    expect(resolveRoute(parseHash(`#/c/${id}/l/oll2`), store)).toEqual({ name: "layers", childId: id });
    expect(resolveRoute(parseHash(`#/c/${id}/cfop2/l/oll2/s/nope`), store)).toEqual({ name: "steps", childId: id, layerId: "oll2", method: "cfop2" });
    expect(resolveRoute(parseHash(`#/c/${id}/cfop2/l/pll2/s/pll-edges/k/nope`), store))
      .toEqual({ name: "cases", childId: id, layerId: "pll2", stepId: "pll-edges", method: "cfop2" });
    const shared = parseHash(`#/c/${id}/cfop2/l/layer-1/s/daisy/k/middle`);
    expect(resolveRoute(shared, store)).toEqual(shared);
    expect(resolveRoute({ name: "intro", childId: id, card: 5, method: "cfop2" }, store)).toEqual({ name: "intro", childId: id, card: 5, method: "cfop2" });
  });
});

describe("CFOP đủ routes", () => {
  test("hash round-trips with the /cfop segment", () => {
    const r: Route = { name: "case", childId: "a", layerId: "f2l", stepId: "f2l-white-up", caseId: "f2l-1", method: "cfop" };
    expect(toHash(r)).toBe("#/c/a/cfop/l/f2l/s/f2l-white-up/k/f2l-1");
    expect(parseHash(toHash(r))).toEqual(r);
    expect(parseHash("#/c/a/cfop")).toEqual({ name: "layers", childId: "a", method: "cfop" });
    expect(parseHash("#/c/a/cfop/intro/2")).toEqual({ name: "intro", childId: "a", card: 2, method: "cfop" });
    expect(methodOf(parseHash("#/c/a/cfop"))).toBe("cfop");
    expect(courseField("3x3", "cfop")).toEqual({ method: "cfop" });
  });
  test("CFOP dễ hashes are unchanged", () => {
    expect(parseHash("#/c/a/cfop2")).toEqual({ name: "layers", childId: "a", method: "cfop2" });
    expect(parseHash("#/c/a/cfop2/l/oll2")).toEqual({ name: "steps", childId: "a", layerId: "oll2", method: "cfop2" });
  });
  test("a link to a layer that has not shipped walks up to the CFOP đủ layers", () => {
    const store = createStore(null);
    const id = store.addChild("Bin", "🐯").id;
    expect(resolveRoute(parseHash(`#/c/${id}/cfop/l/no-such-layer/s/x`), store)).toEqual({ name: "layers", childId: id, method: "cfop" });
  });
});

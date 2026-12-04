import { createStore } from "../src/store";

class MemStorage implements Storage {
  m = new Map<string, string>();
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { this.m.set(k, v); }
}

test("children are listed in insertion order and persist", () => {
  const s = new MemStorage();
  const a = createStore(s);
  const bin = a.addChild("Bin", "🐯");
  a.addChild("Na", "🐰");
  expect(a.listChildren().map((c) => c.name)).toEqual(["Bin", "Na"]);
  const b = createStore(s);
  expect(b.listChildren()).toEqual(a.listChildren());
  expect(b.listChildren()[0].id).toBe(bin.id);
});

test("toggleLearned flips and countLearned counts", () => {
  const st = createStore(new MemStorage());
  const c = st.addChild("Bin", "🐯");
  expect(st.toggleLearned(c.id, "layer-3/yellow-cross/L")).toBe(true);
  expect(st.isLearned(c.id, "layer-3/yellow-cross/L")).toBe(true);
  expect(st.countLearned(c.id, ["layer-3/yellow-cross/L", "layer-3/yellow-cross/dot"])).toBe(1);
  expect(st.toggleLearned(c.id, "layer-3/yellow-cross/L")).toBe(false);
  expect(st.countLearned(c.id, ["layer-3/yellow-cross/L"])).toBe(0);
});

test("stars are per child and removed with the child", () => {
  const s = new MemStorage();
  const st = createStore(s);
  const bin = st.addChild("Bin", "🐯");
  const na = st.addChild("Na", "🐰");
  st.toggleLearned(bin.id, "k");
  expect(st.isLearned(na.id, "k")).toBe(false);
  st.removeChild(bin.id);
  expect(st.listChildren().map((c) => c.name)).toEqual(["Na"]);
  expect(createStore(s).isLearned(bin.id, "k")).toBe(false);
});

test("null storage keeps data in memory for the session", () => {
  const st = createStore(null);
  const c = st.addChild("Bin", "🐯");
  st.toggleLearned(c.id, "k");
  expect(st.isLearned(c.id, "k")).toBe(true);
});

test("a storage that throws on write never throws out", () => {
  const s = new MemStorage();
  s.setItem = () => { throw new Error("QuotaExceeded"); };
  const st = createStore(s);
  const c = st.addChild("Bin", "🐯");
  expect(() => st.toggleLearned(c.id, "k")).not.toThrow();
  expect(st.isLearned(c.id, "k")).toBe(true);
});

test("corrupt JSON starts empty", () => {
  const s = new MemStorage();
  s.setItem("cube-coach:v1", "{not json");
  expect(createStore(s).listChildren()).toEqual([]);
});

test("a storage whose getItem throws starts empty", () => {
  const s = new MemStorage();
  s.getItem = () => { throw new Error("SecurityError"); };
  expect(createStore(s).listChildren()).toEqual([]);
});

test("birth year is stored with the child", () => {
  const s = new MemStorage();
  const st = createStore(s);
  st.addChild("Bin", "🐯", 2019);
  st.addChild("Bố", "🦁", 1988);
  expect(createStore(s).listChildren().map((c) => c.birthYear)).toEqual([2019, 1988]);
});

test("updateChild changes avatar, name and birth year and persists", () => {
  const s = new MemStorage();
  const st = createStore(s);
  const bin = st.addChild("Bin", "🐯", 2019);
  st.toggleLearned(bin.id, "k");
  st.updateChild(bin.id, { avatar: "🦄" });
  st.updateChild(bin.id, { name: "Bin Bin", birthYear: 2018 });
  const again = createStore(s);
  expect(again.listChildren()[0]).toEqual({ id: bin.id, name: "Bin Bin", avatar: "🦄", birthYear: 2018 });
  expect(again.isLearned(bin.id, "k")).toBe(true);
});

test("updateChild can clear the birth year and ignores unknown ids", () => {
  const st = createStore(new MemStorage());
  const bin = st.addChild("Bin", "🐯", 2019);
  st.updateChild(bin.id, { birthYear: undefined });
  expect(st.listChildren()[0].birthYear).toBeUndefined();
  expect(() => st.updateChild("nope", { avatar: "🦄" })).not.toThrow();
});

test("sound setting defaults to on and persists", () => {
  const s = new MemStorage();
  const st = createStore(s);
  expect(st.soundOn()).toBe(true);
  st.setSoundOn(false);
  expect(createStore(s).soundOn()).toBe(false);
});

test("mirror (hidden faces) setting defaults to on and persists", () => {
  const s = new MemStorage();
  const st = createStore(s);
  expect(st.mirrorOn()).toBe(true);
  st.setMirrorOn(false);
  expect(createStore(s).mirrorOn()).toBe(false);
  expect(createStore(s).soundOn()).toBe(true);
});

test("lastCube: 3x3 by default, remembered, cleared when the person is removed", () => {
  const s = new MemStorage();
  const a = createStore(s);
  const bin = a.addChild("Bin", "🐯");
  expect(a.lastCube(bin.id)).toBe("3x3");
  a.setLastCube(bin.id, "2x2");
  expect(createStore(s).lastCube(bin.id)).toBe("2x2");
  a.removeChild(bin.id);
  expect(createStore(s).lastCube(bin.id)).toBe("3x3");
});

test("2x2 stars do not count towards 3x3 stars", () => {
  const st = createStore(new MemStorage());
  const c = st.addChild("Bin", "🐯");
  st.toggleLearned(c.id, "2x2/layer-1/white-corners/right");
  expect(st.countLearned(c.id, ["layer-1/white-corners/right"])).toBe(0);
  expect(st.countLearned(c.id, ["2x2/layer-1/white-corners/right"])).toBe(1);
});

test("lastMethod: basic by default, remembered, cleared when the person is removed", () => {
  const s = new MemStorage();
  const a = createStore(s);
  const bin = a.addChild("Bin", "🐯");
  expect(a.lastMethod(bin.id)).toBe("basic");
  a.setLastMethod(bin.id, "cfop2");
  expect(createStore(s).lastMethod(bin.id)).toBe("cfop2");
  a.removeChild(bin.id);
  expect(createStore(s).lastMethod(bin.id)).toBe("basic");
  expect(JSON.parse(s.getItem("cube-coach:v1")!).lastMethod ?? {}).not.toHaveProperty(bin.id);
});

test("lastMethod: an unknown stored value reads as basic", () => {
  const s = new MemStorage();
  const a = createStore(s);
  const bin = a.addChild("Bin", "🐯");
  const raw = JSON.parse(s.getItem("cube-coach:v1")!);
  raw.lastMethod = { [bin.id]: "weird" };
  s.setItem("cube-coach:v1", JSON.stringify(raw));
  expect(createStore(s).lastMethod(bin.id)).toBe("basic");
});

test("lastMethod remembers CFOP đủ", () => {
  const s = new MemStorage();
  const a = createStore(s);
  const bin = a.addChild("Bin", "🐯");
  a.setLastMethod(bin.id, "cfop");
  expect(createStore(s).lastMethod(bin.id)).toBe("cfop");
});

test("hint is off by default and is remembered", () => {
  const s = new MemStorage();
  const st = createStore(s);
  expect(st.hintOn()).toBe(false);
  st.setHintOn(true);
  expect(createStore(s).hintOn()).toBe(true);
  expect(createStore(s).mirrorOn()).toBe(true);
});

import { parseAlg, invertAlg, expandRepeat, moveLabelVi, moveArrow, isRotation } from "../src/cube/moves";
import { applyFromStart } from "../src/cube/pattern";

test("parseAlg", () => {
  expect(parseAlg("R U' F2")).toEqual([
    { face: "R", amount: 1, text: "R" },
    { face: "U", amount: -1, text: "U'" },
    { face: "F", amount: 2, text: "F2" },
  ]);
  expect(parseAlg("  ")).toEqual([]);
});

test("parseAlg rejects junk", () => {
  expect(() => parseAlg("R Q")).toThrow();
  expect(() => parseAlg("X")).toThrow();
  expect(() => parseAlg("R3")).toThrow();
});

test("invertAlg", () => {
  expect(invertAlg("R U R' U'")).toBe("U R U' R'");
  expect(invertAlg("F2")).toBe("F2");
  expect(invertAlg("")).toBe("");
});

test("expandRepeat", () => {
  expect(expandRepeat("R U R' U'", 2)).toBe("R U R' U' R U R' U'");
});

test("moveLabelVi uses the spec names", () => {
  const L = (s: string) => moveLabelVi(parseAlg(s)[0]);
  expect(L("R")).toBe("Phải lên");
  expect(L("R'")).toBe("Phải xuống");
  expect(L("L")).toBe("Trái xuống");
  expect(L("L'")).toBe("Trái lên");
  expect(L("U")).toBe("Trên qua trái");
  expect(L("U'")).toBe("Trên qua phải");
  expect(L("D")).toBe("Dưới qua phải");
  expect(L("D'")).toBe("Dưới qua trái");
  expect(L("F")).toBe("Trước xoay xuôi kim đồng hồ");
  expect(L("F'")).toBe("Trước xoay ngược kim đồng hồ");
  expect(L("U2")).toBe("Trên qua trái, hai lần");
});

test("moveArrow", () => {
  const A = (s: string) => moveArrow(parseAlg(s)[0]);
  expect(["R", "R'", "L", "L'", "U", "U'", "D", "D'", "F", "F'"].map(A)).toEqual(
    ["⬆", "⬇", "⬇", "⬆", "⬅", "➡", "➡", "⬅", "↻", "↺"],
  );
  expect(A("F2")).toBe("↻×2");
});

describe("wide, slice and rotation moves", () => {
  const ALL = ["R", "L", "U", "D", "F", "B", "r", "l", "u", "d", "f", "b", "M", "E", "S", "x", "y", "z"];
  test.each(ALL)("%s, %s', %s2 parse and invert", (t) => {
    for (const s of [t, `${t}'`, `${t}2`]) expect(parseAlg(s)[0].face).toBe(t);
    expect(invertAlg(`${t} ${t}2 ${t}'`)).toBe(`${t} ${t}2 ${t}'`);
  });
  test("Rw is a wide R", () => expect(parseAlg("Rw'")[0]).toEqual({ face: "r", amount: -1, text: "Rw'" }));
  test("w only follows an upper-case face", () => {
    expect(() => parseAlg("rw")).toThrow();
    expect(() => parseAlg("Mw")).toThrow();
  });
  test.each(ALL)("%s then its inverse is the identity on the cube", async (t) => {
    const solved = await applyFromStart("");
    for (const s of [t, `${t}'`, `${t}2`]) {
      const p = await applyFromStart(`${s} ${invertAlg(s)}`);
      expect(p.isIdentical(solved)).toBe(true);
    }
  });
  test.each(ALL)("%s has a label and an arrow for every amount", (t) => {
    for (const m of parseAlg(`${t} ${t}' ${t}2`)) {
      expect(moveLabelVi(m).length).toBeGreaterThan(0);
      expect(moveArrow(m).length).toBeGreaterThan(0);
    }
  });
  test("labels name the move in the held frame", () => {
    expect(moveLabelVi(parseAlg("r")[0])).toBe("Phải 2 lớp lên");
    expect(moveLabelVi(parseAlg("M")[0])).toBe("Giữa xuống");
    expect(moveLabelVi(parseAlg("x")[0])).toBe("Lật cả khối lên");
    expect(moveLabelVi(parseAlg("y")[0])).toBe("Quay cả khối qua trái");
  });
  test("rotations are marked as whole-cube", () => {
    expect(isRotation(parseAlg("y'")[0])).toBe(true);
    expect(isRotation(parseAlg("M")[0])).toBe(false);
    expect(moveArrow(parseAlg("x")[0]).startsWith("🔄")).toBe(true);
  });
});

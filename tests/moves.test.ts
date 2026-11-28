import { parseAlg, invertAlg, expandRepeat, moveLabelVi, moveArrow } from "../src/cube/moves";

test("parseAlg", () => {
  expect(parseAlg("R U' F2")).toEqual([
    { face: "R", amount: 1, text: "R" },
    { face: "U", amount: -1, text: "U'" },
    { face: "F", amount: 2, text: "F2" },
  ]);
  expect(parseAlg("  ")).toEqual([]);
});

test("parseAlg rejects rotations and junk", () => {
  expect(() => parseAlg("x2")).toThrow();
  expect(() => parseAlg("R Q")).toThrow();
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

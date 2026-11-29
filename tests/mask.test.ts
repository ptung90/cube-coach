import { buildMask } from "../src/cube/mask";

const facelets = (m: ReturnType<typeof buildMask>, orbit: "EDGES" | "CORNERS" | "CENTERS") =>
  m.orbits[orbit]!.pieces.map((p) => p.facelets);

test("regular yellow edges: only those 4 edges coloured, centers always regular", () => {
  const m = buildMask({ regular: ["yellow-edges"] });
  const e = facelets(m, "EDGES");
  expect(e).toHaveLength(12);
  e.forEach((f, i) => expect(f).toEqual(i >= 4 && i <= 7 ? ["regular", "regular"] : ["ignored", "ignored"]));
  facelets(m, "CORNERS").forEach((f) => expect(f).toEqual(["ignored", "ignored", "ignored"]));
  expect(facelets(m, "CENTERS")).toEqual(Array(6).fill(["regular"]));
});

test("topOnly shows only the U/D sticker", () => {
  const m = buildMask({ regular: [], topOnly: ["yellow-corners"] });
  facelets(m, "CORNERS").forEach((f, i) =>
    expect(f).toEqual(i >= 4 ? ["regular", "ignored", "ignored"] : ["ignored", "ignored", "ignored"]),
  );
});

test("dim group with one regular piece; regular wins over dim", () => {
  const m = buildMask({ regular: ["W-G"], dim: ["white-edges"] });
  const e = facelets(m, "EDGES");
  expect(e[0]).toEqual(["regular", "regular"]);
  expect(e[1]).toEqual(["dim", "dim"]);
  expect(e[2]).toEqual(["dim", "dim"]);
  expect(e[3]).toEqual(["dim", "dim"]);
  expect(e[4]).toEqual(["ignored", "ignored"]);
});

test("topOnly wins over dim", () => {
  const m = buildMask({ regular: [], topOnly: ["Y-G"], dim: ["yellow-edges"] });
  expect(facelets(m, "EDGES")[4]).toEqual(["regular", "ignored"]);
  expect(facelets(m, "EDGES")[5]).toEqual(["dim", "dim"]);
});

test("2x2 mask has only the corner orbit", () => {
  const m = buildMask({ regular: ["white-corners"] }, "2x2");
  expect(Object.keys(m.orbits)).toEqual(["CORNERS"]);
  expect(m.orbits.CORNERS!.pieces).toHaveLength(8);
  expect(m.orbits.CORNERS!.pieces.filter((p) => p.facelets[0] === "regular")).toHaveLength(4);
});

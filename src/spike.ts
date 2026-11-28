import { TwistyPlayer } from "cubing/twisty";

type FM = "regular" | "dim" | "oriented" | "ignored";
const mk = (e: (i: number) => FM[], c: (i: number) => FM[]) => ({
  orbits: {
    EDGES: { pieces: Array.from({ length: 12 }, (_, i) => ({ facelets: e(i) })) },
    CORNERS: { pieces: Array.from({ length: 8 }, (_, i) => ({ facelets: c(i) })) },
    CENTERS: { pieces: Array.from({ length: 6 }, () => ({ facelets: ["regular"] as FM[] })) },
  },
});
const I2: FM[] = ["ignored", "ignored"], I3: FM[] = ["ignored", "ignored", "ignored"];

const grid = document.getElementById("grid")!;
const players: Record<string, TwistyPlayer> = {};
function add(id: string, title: string, opts: Record<string, unknown>, m?: unknown) {
  const cell = document.createElement("div");
  cell.className = "cell";
  cell.innerHTML = `<h3>${id}: ${title}</h3>`;
  const p = new TwistyPlayer({ puzzle: "3x3x3", hintFacelets: "none", background: "none", controlPanel: "none", ...opts } as any);
  if (m) (p as any).experimentalStickeringMaskOrbits = m;
  cell.appendChild(p);
  grid.appendChild(cell);
  players[id] = p;
}

add("A", "mặc định", {});
add("B", "z2; cạnh 0 (W-G) regular, cạnh 1-3 dim", { experimentalSetupAlg: "z2" },
  mk((i) => (i === 0 ? ["regular", "regular"] : i < 4 ? ["dim", "dim"] : I2), () => I3));
add("C", "z2; cạnh 4-7 (vàng) chỉ facelet0", { experimentalSetupAlg: "z2" },
  mk((i) => (i >= 4 && i <= 7 ? ["regular", "ignored"] : I2), () => I3));
add("D", "z2; góc 4-7 (vàng) chỉ facelet0", { experimentalSetupAlg: "z2" },
  mk(() => I2, (i) => (i >= 4 ? ["regular", "ignored", "ignored"] : I3)));
add("E", "z2 + R (setup)", { experimentalSetupAlg: "z2 R" });
add("F", "z2 + F R U R' U' F' inverse (setup)", { experimentalSetupAlg: "z2 F U R U' R' F'" },
  mk((i) => (i >= 4 && i <= 7 ? ["regular", "ignored"] : I2), () => I3));
add("G", "camera lat 30 long 30", { experimentalSetupAlg: "z2", cameraLatitude: 30, cameraLongitude: 30 });

(window as any).players = players;

import { buildMask } from "./cube/mask";
add("H", "buildMask topOnly yellow-edges", { experimentalSetupAlg: "z2 F U R U' R' F'" }, buildMask({ regular: [], topOnly: ["yellow-edges"] }));
add("I", "buildMask W-G regular + white-edges dim", { experimentalSetupAlg: "z2 R U R'" }, buildMask({ regular: ["W-G-R"], dim: ["white-edges"] }));

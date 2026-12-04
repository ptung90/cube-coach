# Reverse formula and marked pieces — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On every case page, a reverse-formula row that plays after the formula, and pieces that can be marked (tap, or 💡 suggestion) so the rest of the cube is dimmed.

**Architecture:** The player is given `alg + invert(alg)` as one move list (2n moves); the case page splits it into two chip rows and picks how far ▶ plays. Marks are a list of piece identities turned into a stickering mask (`markedMask`) on top of the step focus; the suggestion is computed from the case's goal (`suggestPieces`). Taps are found by raycasting invisible per-slot boxes added to the puzzle's three.js object, then mapped slot → piece through the current `KPattern`.

**Tech Stack:** Vite 8, vanilla TS, vitest (jsdom), cubing@0.66.1 (kpuzzle, twisty), three (cubing's).

**Spec:** `docs/superpowers/specs/2026-12-04-cube-coach-reverse-and-mark-design.md`

## Global Constraints

- No new dependencies; cubing stays at 0.66.1.
- Never set CSS `display` on `twisty-player`.
- iPad Safari: pointer events, no hover.
- CFOP đủ (`method === "cfop"`) stays silent.
- 375 px wide: no horizontal scroll; the 💡 pill must not overlap "🪞 Gương" or "🎯 Về góc chuẩn".
- Source files LF. Commits: `git -c user.email=9713728+ptung90@users.noreply.github.com -c user.name=ptung90 commit -m "type: description"`.
- Voice: no new sentences. Reverse moves of voiced courses are face moves, already recorded (`allPhrases` covers every R/L/U/D/F/B variant).

## Review Focus

1. Tap right after a drag-rotate (pointer moved ≥ 8 px) must not toggle a mark.
2. Tap during an animated move must do nothing (pattern mid-move is ambiguous).
3. A case whose formula has wide/slice/rotation moves (CFOP đủ: `M2 U M U2 M' U M2`, `x R' U R' D2 …`) — tapped slot must map to the right piece after those moves (centres move, pieces are still found by slot).
4. 2×2: 8 boxes at the 2×2 scale, corners only; suggestion uses corners only.
5. Mirror on/off while marks are set: marks stay (mask is independent of the mirrors).

Tests for 1, 2 are in Task 3 (`isTap`, controller `busy`) and Task 5 (page ignores a pick while busy); 3 in Task 3 (`pieceAtSlot` after an `M2 x` setup); 4 in Tasks 2 and 3; 5 is a browser check in Task 6.

---

### Task 1: Reverse sequence and row-aware play

**Files:**
- Create: `src/cube/reverse.ts`
- Modify: `src/cube/controller.ts` (`playAll` gets `to`; new `busy()`)
- Test: `tests/reverse.test.ts`, `tests/controller.test.ts`

**Interfaces:**
- Produces: `withReverse(alg: string): string` — `alg` followed by `invertAlg(alg)`, single-spaced.
- Produces: `playTarget(index: number, n: number): number` — `2n` when `n < index < 2n`, else `n`.
- Produces: `CaseController.playAll(opts?: { introMs?: number; to?: number }): Promise<void>` — plays until `index === to` (default: all moves); when `index >= to` at start it resets to 0 first.
- Produces: `CaseController.busy(): boolean` — true from an animated `show` until `moveMs(m)` later.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/reverse.test.ts
test("withReverse appends the inverse formula", () => {
  expect(withReverse("R U R' U'")).toBe("R U R' U' U R U' R'");
  expect(withReverse("M2 U x")).toBe("M2 U x x' U' M2");
});
test("playTarget: rest of the reverse row inside it, otherwise the forward row", () => {
  expect([0, 2, 4, 5, 7, 8].map((i) => playTarget(i, 4))).toEqual([4, 4, 4, 8, 8, 4]);
});
// tests/controller.test.ts
test("playAll({to}) stops at to", async () => { /* 8 moves, playAll({to:4}) → index 4 */ });
test("playAll({to}) from index >= to restarts at 0", async () => { /* jumpTo(6) static… index 6, playAll({to:4}) → shown[0] is reset {setupMoves:"",animate:null}, ends at 4 */ });
test("busy() is true during an animated move and false after it", async () => { /* next(); busy() true; advance 1000 ms; false */ });
```

- [ ] **Step 2: Run** `npx vitest run tests/reverse.test.ts tests/controller.test.ts` — Expected: FAIL (module / `to` / `busy` missing).
- [ ] **Step 3: Implement** `src/cube/reverse.ts` and the controller changes (`busyUntil = Date.now() + moveMs(m)` inside `show` when animated).
- [ ] **Step 4: Run** the same command — Expected: PASS. Then `npx vitest run` — all pass.
- [ ] **Step 5: Commit** `feat(case): reverse sequence and row-aware play`

### Task 2: Marks mask and suggestions

**Files:**
- Create: `src/cube/marks.ts`
- Modify: `src/cube/pattern.ts` (export `locate`)
- Test: `tests/marks.test.ts`

**Interfaces:**
- Consumes: `buildMask`, `Focus`, `StickeringMask` (mask.ts); `applyFromStart`, `Goal` (pattern.ts); `PieceRef` (pieces.ts).
- Produces: `markedMask(focus: Focus, marked: PieceRef[], cube?: CubeKind): StickeringMask`
- Produces: `suggestPieces(setup: string, goal: Goal, cube?: CubeKind): Promise<PieceRef[]>` (edges and corners only, in orbit then index order)
- Produces: `samePiece(a: PieceRef, b: PieceRef): boolean`

Rules (spec "Look" and "Suggestions"): no marks → exactly `buildMask(focus)`. With marks: unmarked `regular` facelets → `dim`; centres → `dim`; `ignored` unchanged; a marked piece keeps its facelets except all-`ignored` → all `regular`. Suggestion: `topOriented` → goal pieces not in a top slot with ori 0; `solved`/`permuted` → goal pieces not home (+ ori 0 for `solved`), using the AUF in `["", "U", "U2", "U'"]` (only `""` unless `allowAUF`) that leaves the fewest.

- [ ] **Step 1: Write the failing tests** (`tests/marks.test.ts`)

```ts
test("no marks: the step's own mask", () => expect(markedMask(F2L_FOCUS, [])).toEqual(buildMask(F2L_FOCUS)));
test("marked stays regular, other regular pieces dim, grey stays grey, centres dim", ...);
test("unmarked top-only piece: its one sticker dims; marked top-only piece keeps top-only", ...);
test("a marked grey piece becomes regular", ...);
test("CFOP đủ F2L 1 suggests its pair: one white corner, one middle edge", ...);   // via getLesson("3x3","cfop")
test("T-perm suggests 2 yellow corners and 2 yellow edges; H-perm 4 yellow edges only", ...);
test("OLL 21 (H) suggests the 4 yellow corners only", ...);
test("2×2: every suggested piece is a corner and there is at least one", ...);   // first case of the first 2×2 layer
```

- [ ] **Step 2: Run** `npx vitest run tests/marks.test.ts` — Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `src/cube/marks.ts` (suggestion uses `caseSetup(c)` passed in by the caller; goal = `c.goal ?? step.goal`).
- [ ] **Step 4: Run** — Expected: PASS; full suite passes.
- [ ] **Step 5: Commit** `feat(case): marked-piece mask and goal-based suggestions`

### Task 3: Picking a piece on the 3D cube

**Files:**
- Create: `src/cube/pick.ts`
- Modify: `src/cube/player.ts`
- Test: `tests/pick.test.ts`

**Interfaces:**
- Produces: `type SlotHit = { orbit: "EDGES" | "CORNERS"; slot: number }`
- Produces: `slotCentres(cube: CubeKind): (SlotHit & { pos: [number, number, number] })[]` — positions in slot steps (−1/0/+1 for the 3×3, ±0.5 for the 2×2), library frame U=+y, F=+z, R=+x, in kpuzzle slot order (EDGES UF UR UB UL DF DR DB DL FR FL BR BL; CORNERS UFR URB UBL ULF DRF DFL DLB DBR). The player scales them by the measured cubie spacing.
- Produces: `isTap(down: {x:number;y:number}, up: {x:number;y:number}): boolean` — distance < 8.
- Produces: `pieceAtSlot(p: KPattern, hit: SlotHit): PieceRef` — `{ orbit, index: p.patternData[orbit].pieces[slot] }`.
- Produces on `CasePlayer`: `setMarks(marked: PieceRef[]): void` (applies `markedMask(opts.focus, marked, cube)`) and `onPick(cb: (piece: PieceRef) => void): void` (fires on a tap that hits a box, not while `busy()`; piece from `applyFromStart(\`${setup} ${shown setupMoves} ${shown animate ?? ""}\`)`).

- [ ] **Step 1: Write the failing tests** (`tests/pick.test.ts`)

```ts
test("3×3 has 12 edge and 8 corner slots; UF edge at (0,1,1), UFR corner at (1,1,1), DBR at (1,-1,-1)", ...);
test("2×2 has 8 corner slots at ±0.5", ...);
test("isTap: 7 px is a tap, 8 px is a drag", ...);
test("pieceAtSlot: solved → slot i holds piece i; after R, the UFR slot holds the DRF piece (index 4)", ...);
test("pieceAtSlot after slice and rotation moves (z2 M2 x) still names a real edge/corner", ...);
```

- [ ] **Step 2: Run** `npx vitest run tests/pick.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** pick.ts; in player.ts, after the 3D object exists (`experimentalCurrentThreeJSPuzzleObject()`), add one invisible `Mesh(BoxGeometry)` per slot as children of the puzzle object on a layer no camera renders (e.g. layer 2), raycast with `vantage.camera()` and a `Raycaster` set to that layer; pointerdown/pointerup on the player element feed `isTap`. Measure the cubie spacing in the browser (e.g. `Box3().setFromObject(puzzle)` width / 3, or /2 for 2×2) and keep it as a constant beside `cubeScale`.
- [ ] **Step 4: Run** — Expected: PASS; full suite passes; `npx tsc --noEmit` clean.
- [ ] **Step 5: Commit** `feat(case): tap a piece on the 3D cube`

### Task 4: Remember the 💡 setting

**Files:** Modify `src/store.ts`; Test `tests/store.test.ts`

**Interfaces:** Produces `Store.hintOn(): boolean` (default `false`) and `Store.setHintOn(on: boolean): void`, saved as `settings.hint`.

- [ ] **Step 1: Failing test** `test("hint is off by default and is remembered", …)` — round-trip through a reloaded store like the mirror test.
- [ ] **Step 2: Run** `npx vitest run tests/store.test.ts` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(store): remember the hint setting`

### Task 5: Case page

**Files:**
- Modify: `src/screens/case.ts`, `src/styles.css`
- Modify mocks: `tests/step-bar.test.ts`, `tests/cube-switch.test.ts`, `tests/silent.test.ts` (add `setMarks`, `onPick`, `busy`)
- Test: `tests/case-page.test.ts` (new; mock player records `setMarks` calls, exposes `fire(index, move)` and `pick(piece)`)

**Interfaces:** Consumes everything above. `n = parseAlg(c.alg).length`; the player is mounted with `alg: withReverse(c.alg)`.

Page behaviour (spec "Reverse playback", "Suggest pill"):
- Two chip rows inside `.strip`: forward chips 1..n, then `.strip-reverse` with a label `↩ Ngược` and chips n+1..2n (grouped by `c.repeat` unit in both rows). `.strip-reverse` has class `locked` while index < n (chips `disabled`).
- ⏭ disabled only at 2n; ▶ → `playAll({ ...intro(), to: playTarget(i, n) })`; repeat intro only when index is 0.
- Panel: `finished` class at index n; at 2n label `Về lại hình ban đầu`, note `${n} nước ngược`.
- Next-case button visible when index ≥ n.
- Voice: `say(moveSay(m, i === n))` for i ≤ n; `say(moveSay(m, false))` for reverse moves.
- 💡 pill (class `pill hint-toggle`, text `💡 Gợi ý: bật` / `💡 Gợi ý: tắt`, top-left of the cube box). Marks: one array. On open: suggestion if `hintOn()`, else empty. Pill on → marks = suggestion; off → marks = []. `onPick` toggles the piece. Every change calls `player.setMarks(marks)`.

- [ ] **Step 1: Write the failing tests** (`tests/case-page.test.ts`)

```ts
test("reverse row shows the inverse formula after a ↩ Ngược label, locked until the formula is done", ...); // basic case: chips texts, .locked, disabled
test("at the end of the formula the reverse row unlocks and the next-case button shows", ...); // fire(n, m)
test("▶ inside the reverse row plays to 2n; at n it replays the formula", ...); // records playAll opts.to
test("at 2n the panel says Về lại hình ban đầu", ...);
test("💡 on marks the suggestion, off clears it, and the choice is remembered on the next case", ...);
test("a pick toggles that piece's mark", ...);
test("CFOP đủ stays silent: no speech for reverse moves", ...);
```

- [ ] **Step 2: Run** `npx vitest run tests/case-page.test.ts` — FAIL.
- [ ] **Step 3: Implement** case.ts + CSS (`.strip-reverse.locked { opacity: .45 }`, `.hint-toggle { position: absolute; left: 12px; top: 12px; }`, the `.hint-toggle.off` look like `.mirror-toggle.off`); update the three mocks.
- [ ] **Step 4: Run** `npx vitest run` and `npx tsc --noEmit` — all pass.
- [ ] **Step 5: Commit** `feat(case): reverse row and marked pieces on the case page`

### Task 6: Browser check and deploy

- [ ] `npm run build`, preview (`cube-coach` dev server) at 1024×768 and 375×812, for a basic 3×3 case, a CFOP đủ M-move case (Ua-perm) and a 2×2 case:
  - tap marks/unmarks the tapped piece (check the coloured piece is the one under the finger), drag still rotates without marking, tap mid-animation does nothing;
  - 💡 on → pair / swapped pieces / twisted corners light up; marks follow through the formula and the reverse; mirror toggle keeps marks;
  - reverse row: locked, unlocks at n, ⏭ continues, ends on the case picture;
  - no horizontal scroll at 375; 💡 pill clear of the other pills.
- [ ] Push `main`; wait for the Pages run to succeed.

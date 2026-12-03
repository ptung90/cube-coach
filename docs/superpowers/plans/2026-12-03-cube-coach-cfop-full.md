# CFOP đủ and the step bar — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a third 3×3 method, "CFOP đủ": Cross, F2L 41, OLL 57 and PLL 21. It uses standard formulas (wide, slice and rotation moves), has no voice, and uses the picture as the hold. Add a two-row step bar to every course.

**Architecture:**
- A new lesson file `src/data/cfop-3x3.json` holds the F2L, PLL and OLL layers. `lesson.ts` builds the CFOP đủ lesson from:
  - a renamed copy of beginner `layer-1` (steps `daisy` and `white-cross`);
  - those layers, with each step's hold copied into its cases.
- The move parser learns r l u d f b, M E S and x y z.
- `main.ts` renders CFOP đủ routes with a silent speech and a `silent` class.
- A new `step-bar.ts` renders the bar on the steps, cases and case screens.

**Tech Stack:** Vite 8, vanilla TypeScript, vitest (jsdom), cubing@0.66.1.

**Spec:** `docs/superpowers/specs/2026-12-03-cube-coach-cfop-full-design.md`

## Global Constraints

- `ORIENT = "z2"`: yellow up, white down. In the held frame the front is green and the right is orange, so the front-right F2L pair is corner `W-G-O` and edge `G-O`.
- Never set CSS `display` on `twisty-player`.
- Source files use LF.
- Commit with `git -c user.email=9713728+ptung90@users.noreply.github.com -c user.name=ptung90 commit -m "type: description"`.
- Old hashes, `cfop2` hashes and ⭐ keys must be unchanged. The key format is `layerId/stepId/caseId`.
- Naming in CFOP đủ is `<standard> · <Vietnamese>`:
  - for layer title and subtitle, and for step titles;
  - case names are standard only;
  - holds and move labels are Vietnamese.
- Cơ bản, CFOP dễ and 2×2:
  - keep their voice and names;
  - keep their case-screen buttons (no "Bước tiếp").
- Ids are permanent:
  - layers `f2l`, `oll`, `pll`;
  - steps `f2l-<group>`, `oll-<group>`, `pll-<group>`;
  - cases `f2l-<n>`, `oll-<n>`, `pll-<name>` (lower case, e.g. `pll-ua`, `pll-ja`).
- Every formula comes from a standard set (J Perm / SpeedSolving wiki). It is kept only if its tests pass. When one fails, pick the next common variant and note it in the commit message.
- Run tests with `npx vitest run`. Build with `npm run build`.
- Deploy by pushing `main`; this is authorized for each finished batch. After pushing, wait for the Pages run to succeed.

## Review Focus

1. **Wide, slice and rotation moves animate on the case player and its mirrors**, and the stepper can step back over them. Browser check in Task 7: OLL 1 (r moves), Ua-perm (M moves), and a formula with x.
2. **The step bar on iPad portrait (768px) and phone width (375px).**
   - The second row scrolls sideways inside itself; the page never scrolls sideways.
   - The current chip is visible on load.
   - Browser check in Task 7, and the test in Task 4 (`scrollIntoView` is called).
3. **The three-button method switch fits at 375px** without wrapping text. Browser check in Task 7.
4. **A link to a layer that has not shipped yet** (`#/c/<id>/cfop/l/oll` before batch 3) walks up to the CFOP đủ layers screen. Router test in Task 2.
5. **Leaving CFOP đủ restores voice.** Rendering a CFOP đủ page must not change `store.soundOn()` or `speech.isEnabled()`, and the next Cơ bản page speaks. Test in Task 3.

---

## Batch 1

### Task 1: Wide, slice and rotation moves

**Files:**
- Modify: `src/cube/moves.ts`
- Modify: `src/data/lesson.ts` (`facesInLesson` typing)
- Test: `tests/moves.test.ts`

**Interfaces:**
- Produces:
  - `type Face = "R" | "L" | "U" | "D" | "F" | "B"` (unchanged).
  - `type Turn = Face | "r" | "l" | "u" | "d" | "f" | "b" | "M" | "E" | "S" | "x" | "y" | "z"`.
  - `Move = { face: Turn; amount: 1 | -1 | 2; text: string }`.
  - `parseAlg` accepts each `Turn` with `''`, `'`, `2`, `2'`, plus `Rw`-style wide moves (`Rw` parses to face `r`, keeping its text).
  - `invertAlg`, `moveLabelVi` and `moveArrow` cover every `Turn`.
  - `isRotation(m: Move): boolean` is true for x, y, z.

- [ ] **Step 1: Write failing tests in `tests/moves.test.ts`**

```ts
const ALL = ["R","L","U","D","F","B","r","l","u","d","f","b","M","E","S","x","y","z"];
test.each(ALL)("%s, %s', %s2 parse and invert", (t) => {
  for (const s of [t, `${t}'`, `${t}2`]) expect(parseAlg(s)[0].face).toBe(t);
  expect(invertAlg(`${t} ${t}2 ${t}'`)).toBe(`${t} ${t}2 ${t}'`);
});
test("Rw is a wide R", () => expect(parseAlg("Rw'")[0]).toEqual({ face: "r", amount: -1, text: "Rw'" }));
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
});
```

- [ ] **Step 2: Run** `npx vitest run tests/moves.test.ts`. Expected: FAIL, "Unsupported move: r".

- [ ] **Step 3: Implement in `src/cube/moves.ts`.**
  - **Regex:** `/^([RLUDFBrludfbMESxyz])(w)?(2'?|')?$/`. `w` is only valid after an upper-case face letter, and lowers it.
  - **Labels:**
    - Wide moves copy the face label with " 2 lớp" after the side word, e.g. "Phải 2 lớp lên", "Trên 2 lớp qua trái".
    - M follows L ("Giữa xuống" / "Giữa lên"); E follows D; S follows F.
    - x follows R ("Lật cả khối lên" / "Lật cả khối xuống").
    - y follows U ("Quay cả khối qua trái" / "Quay cả khối qua phải").
    - z follows F ("Nghiêng cả khối xuôi kim đồng hồ" / "Nghiêng cả khối ngược kim đồng hồ").
  - **Arrows:** wide and slice moves use their face's arrow. Rotations use their face's arrow prefixed with "🔄".
  - **`facesInLesson`:** keep filtering to the six faces; only the `Set` type changes.

- [ ] **Step 4: Run** `npx vitest run`. Expected: all pass, including the existing moves, intro and voice tests.

- [ ] **Step 5: Commit** `feat(moves): wide, slice and rotation moves`.

### Task 2: Method `cfop` with the Cross layer

**Files:**
- Modify:
  - `src/cube/kind.ts`
  - `src/router.ts`
  - `src/store.ts`
  - `src/data/lesson.ts`
  - `src/data/types.ts`
  - `src/screens/layers.ts`
  - `src/voice/phrases.ts`
- Create: `src/data/cfop-3x3.json`, containing `{ "layers": [] }` for now.
- Test:
  - `tests/router.test.ts`
  - `tests/store.test.ts`
  - `tests/lesson-data.test.ts`
  - `tests/cube-switch.test.ts`
  - `tests/voice.test.ts`
  - `tests/cfop-full.test.ts` (new)

**Interfaces:**
- Consumes: Task 1's `Move.face: Turn`.
- Produces:
  - `Method = "basic" | "cfop2" | "cfop"`.
  - `OnCube = { cube?: "2x2"; method?: "cfop2" | "cfop" }`.
  - Hash segment `/cfop`.
  - `COURSES` gains `{ cube: "3x3", method: "cfop" }`.
  - `getLesson("3x3", "cfop")`.
  - `VOICED_COURSES` (COURSES without cfop), used by `allPhrases`.
  - `Step.hold?: string`. `lesson.ts` copies it into each case that has no `hold`, so the runtime `Case.hold` is always set.
  - `shortTitle(title: string): string`, which returns the part before " · ".

- [ ] **Step 1: Write failing tests.**
  - **Router:**
    - `toHash({ name: "case", childId: "a", layerId: "f2l", stepId: "f2l-white-up", caseId: "f2l-1", method: "cfop" })` is `"#/c/a/cfop/l/f2l/s/f2l-white-up/k/f2l-1"`, and `parseHash` round-trips it.
    - `"#/c/a/cfop2"` still parses to `method: "cfop2"`.
    - `"#/c/a/cfop/intro/2"` parses.
    - **Review Focus 4:** `resolveRoute` of `"#/c/a/cfop/l/oll"` returns `{ name: "layers", childId: "a", method: "cfop" }` while the CFOP đủ lesson has no `oll` layer.
  - **Store:** `setLastMethod(id, "cfop")`, then `lastMethod(id)` is `"cfop"`.
  - **lesson-data:** `EXPECTED_STEPS["3x3/cfop"] = { "layer-1": ["daisy", "white-cross"] }` and `SIDE_COLOR_STEPS["3x3/cfop"] = ["white-cross"]`.
  - **`tests/cfop-full.test.ts`:**

```ts
const cfop = getLesson("3x3", "cfop");
test("Cross layer: beginner ids and content, international names", () => {
  const [cross] = cfop.layers;
  expect(cross.id).toBe("layer-1");
  expect([cross.title, cross.subtitle]).toEqual(["Cross", "Dấu thập"]);
  expect(cross.steps.map((s) => s.title)).toEqual(["Daisy · Bông hoa", "Cross · Dấu cộng trắng"]);
  const basic = getLesson().layers[0].steps;
  cross.steps.forEach((s, i) => expect({ ...s, title: "" }).toEqual({ ...basic[i], title: "" }));
});
test("shortTitle keeps the standard part", () => expect(shortTitle("Lightning · Tia chớp")).toBe("Lightning"));
```

  - **cube-switch:**
    - The method switch has buttons "Cơ bản", "CFOP dễ", "CFOP đủ".
    - Tapping "CFOP đủ" navigates to `{ name: "layers", childId, method: "cfop" }`.
    - The route sweep for `("3x3", "cfop")` stays inside `method: "cfop"`.
  - **Voice:** no phrase in `allPhrases()` comes from the CFOP đủ lesson. It is enough that the phrase count is unchanged from before the task; record the number in the test.
- [ ] **Step 2: Run** `npx vitest run`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.**
  - **Router:** the regexes become `(\/2x2|\/cfop2|\/cfop)?`, with `cfop2` before `cfop`. `methodOf` and `courseOfSegment` handle `cfop`.
  - **Store:** `lastMethod` returns the stored value if it is `"cfop2"` or `"cfop"`, otherwise `"basic"`.
  - **`lesson.ts`:**
    - `CFOP_3X3 = { method: "cfop-3x3", layers: [crossLayer, ...withStepHolds(dataCfop.layers)] }`.
    - `crossLayer` copies `BASIC_3X3.layers[0]` with title "Cross" and subtitle "Dấu thập". Its steps are `daisy` and `white-cross` only, with the two titles above.
  - **Method switch:** a third button, `{ method: "cfop", label: "CFOP đủ" }`.
- [ ] **Step 4: Run** `npx vitest run`. Expected: all pass.
- [ ] **Step 5: Commit** `feat(cfop): CFOP đủ method with the Cross layer`.

### Task 3: CFOP đủ is silent

**Files:**
- Modify: `src/main.ts`, `src/styles.css`
- Create: `src/silent.ts`
- Test: `tests/silent.test.ts`

**Interfaces:**
- Produces:
  - `SILENT_SPEECH: Speech`. Every method is a no-op, and `available()` resolves `false`.
  - `courseDeps(deps: Deps, method: Method): Deps`. It returns `{ ...deps, speech: SILENT_SPEECH }` for `"cfop"`, else `deps`.
- **CSS:** `#app.silent .speak, #app.silent .sound-toggle { visibility: hidden; }`.

- [ ] **Step 1: Write failing tests.**
  - `courseDeps(deps, "cfop").speech.speak("x")` never calls the real `speak` (spy).
  - `courseDeps(deps, "basic")` returns `deps` itself.
  - **Review Focus 5:**
    - Render the CFOP đủ case `layer-1/white-cross/<first case>` through `courseDeps`.
    - Then render the basic case with the real deps.
    - The real `speak` spy is called only during the basic render, and `store.soundOn()` is unchanged.
- [ ] **Step 2: Run** `npx vitest run tests/silent.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement.** In `main.ts` `render()`:
  - for routes with a `childId`, compute `const d = courseDeps(deps, methodOf(r))` and pass `d` to the renderer;
  - `root.classList.toggle("silent", methodOf(r) === "cfop")`.
- [ ] **Step 4: Run** `npx vitest run`. Expected: all pass.
- [ ] **Step 5: Commit** `feat(cfop): CFOP đủ pages are silent`.

### Task 4: The step bar

**Files:**
- Create: `src/screens/step-bar.ts`
- Modify:
  - `src/screens/steps.ts`
  - `src/screens/cases.ts`
  - `src/screens/case.ts`
  - `src/styles.css`
- Test: `tests/step-bar.test.ts`

**Interfaces:**
- Consumes: `getLesson`, `courseField`, `shortTitle` (Task 2).
- Produces: `stepBar(deps: Deps, childId: string, cube: CubeKind, method: Method, layerId: string, stepId?: string): HTMLElement`.
  - **Root:** `nav.step-bar` with `aria-label="Các bước"`.
  - **First row:** `.step-bar-layers`, one `button` per layer. The current layer has `.on` and `aria-pressed="true"`.
  - **Second row:** `.step-bar-steps`, one `button` per step of the shown layer. The current step has `.on`.
  - **Chip text:** `shortTitle(title)` in CFOP đủ, else the full title. Layer chips show `layer.title`.
- **CSS:** each row is `display:flex; overflow-x:auto; gap:8px`. Chips are `min-height:44px`, `white-space:nowrap`, in the `.method-switch` button style. The bar is at most about 110px tall.
- **Placement:** the bar is inserted right after `header(...)` on all three screens.

- [ ] **Step 1: Write failing tests.**

```ts
test("lists the course's layers and the current layer's steps, current ones highlighted", () => {
  const bar = stepBar(deps, child.id, "3x3", "basic", "layer-3", "yellow-edges");
  expect([...bar.querySelectorAll(".step-bar-layers button")].map((b) => b.textContent)).toEqual(["Tầng 1", "Tầng 2", "Tầng 3"]);
  expect(bar.querySelector(".step-bar-layers .on")?.textContent).toBe("Tầng 3");
  expect(bar.querySelectorAll(".step-bar-steps button")).toHaveLength(4);
  expect(bar.querySelector(".step-bar-steps .on")?.textContent).toBe(findStep("layer-3", "yellow-edges")!.title);
});
test("a layer chip switches the second row without navigating", () => { /* click Tầng 1: navigate not called, 3 step chips, none .on */ });
test("a step chip opens that step's cases in the same course", () => {
  /* method "cfop2": click the oll2 layer chip, then its first step chip:
     navigate called with { name: "cases", childId, layerId: "oll2", stepId: "oll-cross", method: "cfop2" } */
});
test("the current step is scrolled into view", () => { /* stub Element.prototype.scrollIntoView, render renderCases, expect called on the .on chip */ });
test("every course screen shows the bar", () => {
  /* renderSteps, renderCases and renderCase for 3x3/basic, 3x3/cfop2, 3x3/cfop and 2x2 each contain nav.step-bar */
});
test("CFOP đủ chips use the standard name", () => { /* cfop Cross layer: step chips are "Daisy", "Cross" */ });
```

- [ ] **Step 2: Run** `npx vitest run tests/step-bar.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `scrollIntoView({ inline: "center", block: "nearest" })` on the current step chip, after insertion (`requestAnimationFrame`, or a direct call when the element is connected).
  - When the 2×2 or another course has one layer with one step, still render both rows.
- [ ] **Step 4: Run** `npx vitest run`. Expected: all pass. The cube-switch sweep still stays inside each course.
- [ ] **Step 5: Commit** `feat(nav): step bar on the steps, cases and case screens`.

### Task 5: "Tiếp" and "Bước tiếp" in CFOP đủ

**Files:**
- Modify: `src/data/lesson.ts`, `src/screens/case.ts`
- Test: `tests/cfop-full.test.ts`

**Interfaces:**
- Produces: `nextInCourse(cube: CubeKind, method: Method, layerId: string, stepId: string, caseId: string): { kind: "case"; caseId: string; name: string } | { kind: "step"; layerId: string; stepId: string; title: string } | null`.
  - It returns:
    - the next case in the step;
    - else the next step in the same layer;
    - else the first step of the next layer;
    - else `null`.
  - `case.ts` uses it only when `method === "cfop"`:
    - for a case it renders "Tiếp: <name> ›";
    - for a step it renders "Bước tiếp: <title> ›", which navigates to that step's cases route.
  - Other methods keep `c.next` exactly as now.

- [ ] **Step 1: Write failing tests.**
  - `nextInCourse("3x3", "cfop", "layer-1", "daisy", <last daisy case id>)` is `{ kind: "step", layerId: "layer-1", stepId: "white-cross", title: "Cross · Dấu cộng trắng" }`.
  - With only the Cross layer, `nextInCourse` of the last `white-cross` case is `null`. Update this expectation in Task 6, when `f2l` exists.
  - In `renderCase` for basic `layer-2/middle-edges/<a case without next>`, after the move index reaches the end, there is no `.next-case` button.
  - For CFOP đủ on the last daisy case, the done state shows a `.next-case` reading "Bước tiếp: Cross · Dấu cộng trắng ›".
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run`. Expected: all pass.
- [ ] **Step 5: Commit** `feat(cfop): Tiếp and Bước tiếp in CFOP đủ`.

### Task 6: F2L (41 cases)

**Files:**
- Modify: `src/data/cfop-3x3.json`
- Test:
  - `tests/cfop-full.test.ts`
  - `tests/lesson-data.test.ts` (`EXPECTED_STEPS` gains the `f2l` row)

**Interfaces:**
- **Layer:** `{ id: "f2l", order: 2, title: "F2L", subtitle: "Ghép cặp", say: "" }`.
- **Steps, in this order** (titles exact):

  | id | title | Cases |
  |---|---|---|
  | `f2l-white-up` | White up · Trắng nhìn lên | 8 |
  | `f2l-white-right` | White right · Trắng nhìn phải | 8 |
  | `f2l-white-front` | White front · Trắng nhìn trước | 8 |
  | `f2l-edge-slot` | Edge in slot · Cạnh trong khe | 6 |
  | `f2l-corner-slot` | Corner in slot · Góc trong khe | 6 |
  | `f2l-both-slot` | Both in slot · Cả hai trong khe | 5 |

- **Shared by every F2L step:**
  - `hold`: "Quay cả khối cho khe cần làm về phía trước bên phải, rồi xoay mặt trên cho giống hình."
  - `sideColors: false`, `say: ""`.
  - `focus: { regular: ["white-edges", "white-corners", "middle-edges"] }`.
  - `keep: ["white-edges", "W-G-R", "W-B-R", "W-B-O", "G-R", "B-R", "B-O"]`.
  - `goal: { kind: "solved", pieces: ["white-edges", "white-corners", "middle-edges"] }`.
  - `goalShow: { focus: <same as focus> }`.
- **Cases:**
  - `{ id: "f2l-<n>", name: "F2L <n>", alg }`.
  - `<n>` is the case's number in the J Perm / SpeedSolving 1–41 list.
  - The formula is the source's main one, rewritten without a leading y/y'/d rotation. Pick a variant for the front-right slot instead.

- [ ] **Step 1: Write failing tests in `tests/cfop-full.test.ts`.**
  - **Helpers (test-only):**
    - `pairState(p)` returns `{ c: [pos, ori], e: [pos, ori] }` for corner `W-G-O` and edge `G-O`. Use `locate` logic as in `pattern.ts`, re-implemented in the test.
    - `pairClass(p)` is the lexicographic minimum of `JSON.stringify(pairState(...))` over the four AUFs.
    - `groupOf(p)` derives the step id from the corner position (top or slot), its orientation (white up / right / front), and the edge position (top or slot).
  - **For every F2L case:**
    - **Centres home:** `applyFromStart(caseSetup(c))` has `CENTERS` pieces `[0..5]` and orientation all `0`, the same as the reference.
    - **Not solved:** the setup does not meet the step goal.
    - **In the right step:** `groupOf(setup) === step.id`.
  - **Completeness:** 41 cases, 41 distinct `pairClass` values, and per-step counts 8/8/8/6/6/5.
  - **Names:** every name matches `/^F2L \d+$/`, numbers are unique and in 1–41, and the id is `f2l-<n>`.
  - **Next:** `nextInCourse` of the last `white-cross` case is now `{ kind: "step", layerId: "f2l", stepId: "f2l-white-up", ... }`.
- [ ] **Step 2: Run** `npx vitest run tests/cfop-full.test.ts`. Expected: FAIL.
- [ ] **Step 3: Fill the F2L layer in `cfop-3x3.json`.**
  - Fetch the 41 cases and their numbers from jperm.net/algs/f2l (or the SpeedSolving wiki F2L page) with the web-fetch agent.
  - Write each formula in the held frame, front-right slot.
  - Place each case in the step that `groupOf` gives it, sorted by number.
- [ ] **Step 4: Run** `npx vitest run`. Expected: all pass. For each failing case:
  - a wrong group: move the case;
  - a duplicate class: a transcription error, so recheck that formula;
  - centres not home: the formula's rotations don't cancel, so use a variant.
- [ ] **Step 5: Commit** `feat(cfop): F2L 41 cases`.

### Task 7: Batch 1 browser check and deploy

- [ ] **Step 1:**
  - `npm run build`.
  - Restart the preview: stop the PID on 4173 and run `npx vite preview --port 4173 --strictPort` in the background.
  - Open `http://localhost:4173/#/c/bin/cfop`.
- [ ] **Step 2: Check, at 768×1024 and at 375×812** (Review Focus 1–3):
  - The three method buttons fit.
  - The step bar rows scroll inside themselves, and `document.documentElement.scrollWidth <= innerWidth`.
  - The current chip is visible.
  - F2L thumbnails show only the pair coloured on top.
  - One F2L case steps forward and back through every move.
  - No speaker buttons and no speech requests (network shows no `/voice/` mp3 on CFOP đủ pages).
  - Cơ bản still shows speakers.
- [ ] **Step 3:** `git push origin main`, wait for the Pages run to succeed, and open the live `#/` once.

## Batch 2

### Task 8: PLL (21 cases)

**Files:**
- Modify: `src/data/cfop-3x3.json`
- Test:
  - `tests/cfop-full.test.ts`
  - `tests/lesson-data.test.ts` (`EXPECTED_STEPS` adds `pll`; `SIDE_COLOR_STEPS` adds all PLL steps)

**Interfaces:**
- **Layer:** `{ id: "pll", order: 3, title: "PLL", subtitle: "Hàng 3", say: "" }`. Its order becomes 4 in Task 10, when `oll` is inserted before it.
- **Steps:**

  | id | title | Cases |
  |---|---|---|
  | `pll-epll` | Edges only (EPLL) · Chỉ đổi cạnh | ua ub h z |
  | `pll-corners-only` | Corners only · Chỉ đổi góc | aa ab e |
  | `pll-adjacent` | Adjacent swap · Hai góc kề | t f ja jb ra rb |
  | `pll-g` | G perms · Nhóm G | ga gb gc gd |
  | `pll-diagonal` | Diagonal swap · Hai góc chéo | v y na nb |

- **Case shape:** `{ id: "pll-<x>", name: "<X>-perm", alg }`. Names are e.g. "Ua-perm", "T-perm", "Ga-perm".
- **Shared by every PLL step:**
  - `hold`: "Xoay mặt trên cho các dải màu giống hình. Màu trên khối có thể khác hình, chỉ cần chỗ nào giống màu nhau thì khớp."
  - `sideColors: true`, `sideNote` the same as CFOP dễ's `pll-corners` note, `thumb: "2d-ll"`.
  - `focus: { regular: ["white-edges", "white-corners", "middle-edges", "yellow-edges", "yellow-corners"] }`.
  - `keep: ["white-edges", "white-corners", "middle-edges"]`.
  - `goal: { kind: "solved", pieces: ["yellow-edges", "yellow-corners"], allowAUF: true }`.
  - `goalShow: { focus: <same> }`.

- [ ] **Step 1: Write failing tests.**
  - **For every PLL case:**
    - centres home;
    - the setup has the whole top yellow (`topOriented` on the yellow edges and corners);
    - the setup is not solved up to AUF.
  - **Completeness:**
    - `pllClass(p)` is the minimum over pre-AUF `a` and post-AUF `k` of the string of `(home(slot) + k) % 4` for top corners then edges, using `shift`/`home` as in `cfop2.test.ts`.
    - 21 cases give 21 distinct classes, and none equals the identity class.
  - **Groups:**
    - `pll-epll` setups have the corners solved up to AUF;
    - `pll-corners-only` setups have the edges solved up to AUF;
    - the others have neither.
  - **Next:** the last F2L case's `nextInCourse` is `{ kind: "step", layerId: "pll", stepId: "pll-epll", ... }`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Fill the PLL layer.** Take the formulas from jperm.net/algs/pll. Keep their M, x and wide moves.
- [ ] **Step 4: Run** `npx vitest run`. Expected: all pass. Fix failures as in Task 6.
- [ ] **Step 5: Commit** `feat(cfop): PLL 21 cases`.

### Task 9: Batch 2 check and deploy

- [ ] Build and restart the preview.
- [ ] Open `pll-epll` and `pll-g` at 768px and check:
  - the 2D pictures show four side rows;
  - Ua-perm animates its M moves forward and back;
  - a formula with x shows the whole-cube mark "🔄" in the big arrow.
- [ ] Push, wait for Pages, and open the live site.

## Batch 3

### Task 10: OLL (57 cases)

**Files:**
- Modify: `src/data/cfop-3x3.json`. Insert `oll` before `pll`; orders become f2l 2, oll 3, pll 4.
- Test:
  - `tests/cfop-full.test.ts`
  - `tests/lesson-data.test.ts`

**Interfaces:**
- **Layer:** `{ id: "oll", order: 3, title: "OLL", subtitle: "Mặt vàng", say: "" }`.
- **Steps, in this order** (ids, titles and case numbers exact):

  | id | title | Cases |
  |---|---|---|
  | `oll-dot` | Dot · Dấu chấm | 1 2 3 4 17 18 19 20 |
  | `oll-ocll` | Cross (OCLL) · Dấu cộng | 21 22 23 24 25 26 27 |
  | `oll-corners` | Corners oriented · Góc xong | 28 57 |
  | `oll-i` | I-shape · Chữ I | 51 52 55 56 |
  | `oll-lightning` | Lightning · Tia chớp | 7 8 11 12 39 40 |
  | `oll-square` | Square · Hình vuông | 5 6 |
  | `oll-fish` | Fish · Con cá | 9 10 35 37 |
  | `oll-w` | W-shape · Chữ W | 36 38 |
  | `oll-p` | P-shape · Chữ P | 31 32 43 44 |
  | `oll-t` | T-shape · Chữ T | 33 45 |
  | `oll-c` | C-shape · Chữ C | 34 46 |
  | `oll-l` | L-shape · Chữ L | 47 48 49 50 53 54 |
  | `oll-awkward` | Awkward · Lệch | 29 30 41 42 |
  | `oll-knight` | Knight move · Mã nhảy | 13 14 15 16 |

- **Case shape:** `{ id: "oll-<n>", name: "OLL <n>", alg }`. Add nicknames in brackets for 21 (H), 22 (Pi), 26 (Antisune) and 27 (Sune).
- **Shared by every OLL step:**
  - `hold`: "Xoay mặt trên cho phần vàng giống hình."
  - `thumb: "2d-ll"`, `sideColors: false`.
  - `focus: { regular: ["white-edges", "white-corners", "middle-edges"], topOnly: ["yellow-edges", "yellow-corners"] }`.
  - `keep: ["white-edges", "white-corners", "middle-edges"]`.
  - `goal: { kind: "topOriented", pieces: ["yellow-edges", "yellow-corners"] }`.
  - `goalShow: { focus: <same> }`.

- [ ] **Step 1: Write failing tests.**
  - **For every OLL case:** centres home, and the setup is not all-yellow on top.
  - **Completeness:**
    - `ollClass(p)` is the minimum over the four AUFs of the corner orientations `[0..3]` joined with the edge orientations `[0..3]`.
    - 57 cases give 57 distinct classes.
  - **Groups**, using `upSlots` from `cfop2.test.ts`:
    - `oll-dot` has 0 edges up;
    - `oll-ocll` has 4 edges up and not 4 corners;
    - `oll-corners` has 4 corners up and not 4 edges;
    - `oll-i` has 2 opposite edges up;
    - every other step has exactly 2 edges up.
  - **Order:** the layer order is `layer-1, f2l, oll, pll`, and `nextInCourse` of the last F2L case points to `oll-dot`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Fill the OLL layer.** Take the formulas from jperm.net/algs/oll. Keep their wide moves.
- [ ] **Step 4: Run** `npx vitest run`. Expected: all pass.
- [ ] **Step 5: Commit** `feat(cfop): OLL 57 cases`.

### Task 11: Batch 3 check, final review and deploy

- [ ] Build and restart the preview.
- [ ] Check `oll-dot` (wide moves) and `oll-knight` at 768px and 375px. The step bar's OLL row of 14 chips scrolls, and the current one is centred.
- [ ] Final whole-branch review on the most capable model (`superpowers:executing-plans` → Final Review). Range: `bce4c4e..HEAD`.
- [ ] Push, wait for Pages, and open the live site.

# Cube Coach — CFOP dễ (phase 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the 3×3 a choice of method, "Cơ bản | CFOP dễ". CFOP dễ is the beginner layers 1–2 followed by 2-look OLL and 2-look PLL, and its OLL/PLL case pictures are 2D last-layer diagrams.

**Architecture:**
- **Methods.** A `Method = "basic" | "cfop2"` sits next to `CubeKind`. A lesson is looked up by (cube, method). The 2×2 ignores the method.
- **CFOP dễ lesson.** It is built in `lesson.ts`: the basic `layer-1` and `layer-2` objects (shared, so they keep the same ⭐ keys), plus two layers from a new JSON file.
- **Routes.** A route gets an optional `method: "cfop2"`, written into the hash as `/cfop2`. If it is absent, the method is basic, so old routes and hashes stay byte-identical.
- **Screens.** Every screen takes a trailing `method = "basic"` parameter, as was done earlier with `cube`.
- **Pictures.** A step can ask for 2D thumbnails through `Step.thumb`.

**Tech Stack:** Vite 8, vanilla TypeScript, vitest (jsdom where noted), cubing@0.66.1, edge-tts via `npm run voice`.

**Spec:** `docs/superpowers/specs/2026-11-30-cube-coach-cfop-design.md` (phase 1 only)

## Global Constraints

**Do not change**
- No new dependencies; cubing stays at 0.66.1.
- Every existing hash parses and prints exactly as before. This covers basic 3×3 hashes (`#/c/<id>/l/layer-1`) and 2×2 hashes (`#/c/<id>/2x2/...`).
- ⭐ keys do not change. 3×3 keys are `layer/step/case` with no method prefix; 2×2 keys are `2x2/layer/step/case`.
- The 2×2 course does not change in any way.

**CFOP dễ paths:** `#/c/<id>/cfop2`, `#/c/<id>/cfop2/intro/<n>` (n in 1..5) and `#/c/<id>/cfop2/l/…/s/…/k/…`.

**Formulas:** use only R L U D F B moves. If a proposed formula fails its tests, replace it with a face-turn equivalent and record the change in the ledger as a Ruling.

**Copy**
- Use "công thức", never "thuật toán".
- "OLL" and "PLL" may appear only in layer subtitles, never in spoken text.
- Every spoken sentence is built in `src/voice/phrases.ts` and has a recorded clip (`npm run voice`).

**UI:** the method switch buttons are ≥ 52 px tall, in the same pill style as the cube switch, with at most 3 buttons in a row.

**Code rules**
- Source files use LF.
- Never set CSS `display` on `twisty-player`.
- Commits use `git -c user.email=9713728+ptung90@users.noreply.github.com -c user.name=ptung90 commit -m "type: description"`.

## Review Focus

1. **A navigation on a CFOP dễ screen that forgets `method`** drops the child into Cơ bản, often on a shared layer where nothing looks wrong. Expect: every link on every CFOP dễ screen keeps `method: "cfop2"`. Pinned by the sweep test in Task 4.
2. **A hold text that does not match the picture.** For example, the text says "L at back-left" but the setup has it elsewhere. Expect: every position named in a hold is computed from the setup by a test. Pinned in Tasks 1–2.
3. **Two pictures in one step that are the same case after a top turn.** The child cannot tell which to pick. Pinned by the distinct-case tests in Tasks 1–2.
4. **A 2D picture drawn with the wrong side at the bottom**, so that "phía trước" in the hold is not the bottom edge of the picture. Expect: the front face is at the bottom. Pinned by the browser check in Task 6, using the "Chữ L" case: the L must appear at the top-left.
5. **Returning from 2×2 to 3×3 lands in the wrong method,** or a deep link silently changes the remembered method. Pinned in Task 4.

## File map

| File | Change |
|---|---|
| `src/cube/kind.ts` | Add `Method`. |
| `src/data/types.ts` | Add `Step.thumb?: "3d" \| "2d-ll"`. |
| `src/data/cfop2-3x3.json` | **New.** Layers `oll2` and `pll2`. |
| `src/data/lesson.ts` | Lessons keyed by (cube, method); `Course`; `COURSES`; `method` param on `getLesson`, `find*` and `facesInLesson`. |
| `src/router.ts` | `method` on routes; `methodOf`, `courseField`; `/cfop2` in the hash; `resolveRoute` per course. |
| `src/store.ts` | `lastMethod` and `setLastMethod`. |
| `src/screens/*.ts`, `src/main.ts` | Thread `method`; method switch; the cube switch and person tap remember the method. |
| `src/cube/thumb.ts` | A `style` param that adds `"2d-ll"`. |
| `src/voice/phrases.ts` | `allPhrases` iterates `COURSES`. |
| `src/styles.css` | `.method-switch`, `.layer-4`, `.thumb-2d`. |
| Tests | `tests/lesson-data.test.ts`, `tests/cfop2.test.ts` (new), `tests/router.test.ts`, `tests/store.test.ts`, `tests/cube-switch.test.ts`, `tests/voice.test.ts` |

---

### Task 1: Course model and the OLL layer

**Files:**
- Modify: `src/cube/kind.ts`, `src/data/types.ts`, `src/data/lesson.ts`
- Create: `src/data/cfop2-3x3.json`, `tests/cfop2.test.ts`
- Modify: `tests/lesson-data.test.ts`

**Interfaces:**
- **Produces:**
  - `type Method = "basic" | "cfop2"` (in `kind.ts`)
  - `type Course = { cube: CubeKind; method: Method }` and `const COURSES: readonly Course[]`, in this order: 3x3/basic, 3x3/cfop2, 2x2/basic (in `lesson.ts`)
  - `getLesson(cube = "3x3", method: Method = "basic"): Lesson`. A 2×2 always gets the 2×2 lesson.
  - `facesInLesson(cube, method)`
  - `findLayer(layerId, cube, method)`, `findStep(layerId, stepId, cube, method)` and `findCase(layerId, stepId, caseId, cube, method)`: the new param comes last and defaults to `"basic"`.
  - `Step.thumb?: "3d" | "2d-ll"`
- **Unchanged:** `caseKey` and `caseKeysOf*`. The method never enters a key.

**The CFOP dễ lesson:**
- `{ method: "cfop2-3x3", layers: [basic.layers[0], basic.layers[1], ...cfop2.layers] }`
- The first two entries are the **same objects** as in the basic lesson, not copies.

**Layer `oll2`**
- `order: 3`, `title: "Mặt vàng"`, `subtitle: "OLL · 2 bước"`, `say: "Mặt vàng. Hai bước để cả mặt trên màu vàng."`
- Steps:

| Step | `oll-cross` "Dấu cộng vàng" | `oll-corners` "Mặt vàng" |
|---|---|---|
| say | "Bước một. Làm dấu cộng vàng ở mặt trên." | "Bước hai. Làm cả mặt trên màu vàng." |
| sideColors | false | false |
| thumb | "2d-ll" | "2d-ll" |
| focus | `{ regular: [], topOnly: ["yellow-edges"] }` | `{ regular: [], topOnly: ["yellow-edges", "yellow-corners"] }` |
| keep | white-edges, white-corners, middle-edges | same |
| goal | `topOriented` on `["yellow-edges"]` | `topOriented` on `["yellow-edges", "yellow-corners"]` |
| goalShow | regular: the keep pieces; topOnly: yellow-edges | regular: the keep pieces; topOnly: yellow-edges, yellow-corners |

- Cases. The setup is the inverse of the formula; no case uses `next`.

| step | id | name | alg | hold |
|---|---|---|---|---|
| oll-cross | dot | Chấm | `F R U R' U' F' U2 F U R U' R' F'` | "Chỉ có chấm vàng ở giữa: cầm cách nào cũng được" |
| oll-cross | L | Chữ L | `F U R U' R' F'` | "Cầm cho chữ L vàng nằm phía sau và bên trái" |
| oll-cross | line | Đường thẳng | `F R U R' U' F'` | "Cầm cho đường vàng nằm ngang, từ trái sang phải" |
| oll-corners | sune | Con cá | `R U R' U R U2 R'` | "Một góc vàng ở trên: cầm góc đó ở {slot}" |
| oll-corners | antisune | Con cá ngược | `R U2 R' U' R U' R'` | "Một góc vàng ở trên: cầm góc đó ở {slot}" |
| oll-corners | h | Hai cặp mắt | `R U R' U R U' R' U R U2 R'` | "Không góc nào vàng ở trên: xoay mặt trên cho giống hệt hình" |
| oll-corners | pi | Cái bàn | `R U2 R2 U' R2 U' R2 U2 R` | same as h |
| oll-corners | headlights | Đèn pha | `R2 D R' U2 R D' R' U2 R'` | "Hai góc vàng ở trên nằm cạnh nhau: xoay mặt trên cho giống hệt hình" |
| oll-corners | t | Chữ T | `L F R' F' L' F R F'` | same as headlights |
| oll-corners | bowtie | Cái nơ | `R' F R B' R' F' R B` | "Hai góc vàng ở trên nằm chéo nhau: xoay mặt trên cho giống hệt hình" |

- **`{slot}`** is the `SLOT_VI` phrase of the corner that the test in Step 1 computes for that setup.

**Test helpers** (in `tests/cfop2.test.ts`):
- The slots are cubing.js's U-layer positions: corners 0 UFR, 1 URB, 2 UBL, 3 ULF; edges 0 UF, 1 UR, 2 UB, 3 UL.
- `SLOT_VI = ["phía trước bên phải", "phía sau bên phải", "phía sau bên trái", "phía trước bên trái"]`
- `upSlots(p, orbit)`: the top slots whose yellow piece has `orientation 0`.
- `shift(p, orbit, slot) = (home(piece at slot) − slot) mod 4`, where `home` is that piece's position in `applyFromStart("")`.
- `anyHold(step, c)`: for k in 0..3, `setup + relabelY(alg, k)` meets the goal. Move `relabelY` from `lesson-data.test.ts` into a shared `tests/helpers.ts` and import it in both files.

- [ ] **Step 1: Write the failing tests**
  - **`tests/lesson-data.test.ts`:**
    - Turn the per-lesson `describe.each` (structure, every case, goal pictures, setups not finished) into `describe.each(COURSES)`, using `getLesson(cube, method)` and labelled `${cube}/${method}`.
    - Key `EXPECTED_STEPS` and `SIDE_COLOR_STEPS` by that label. `"3x3/cfop2"` expects layers `layer-1`, `layer-2` and `oll2`, with `oll2: ["oll-cross", "oll-corners"]`.
    - Add a check that `lesson.layers.map(l => l.order)` is `[1..n]`.
  - **`tests/cfop2.test.ts`:**
    - `"CFOP dễ shares the beginner layers 1–2 as the same objects"`: `getLesson("3x3","cfop2").layers[0]` `toBe` `getLesson().layers[0]`, and the same for `[1]`.
    - `"3x3 layer ids are unique across methods except the shared ones"`: the ids in both lessons are exactly `["layer-1","layer-2"]`.
    - `"2x2 ignores the method"`: `getLesson("2x2","cfop2")` `toBe` `getLesson("2x2")`.
    - `"OLL cross: L at back-left, line left–right"`: `upSlots(setup(L), "EDGES")` sorted equals `[2,3]`; the same for line equals `[1,3]`.
    - `"the dot setup has no yellow edge up"`: `upSlots(setup(dot), "EDGES")` equals `[]`.
    - `"OLL corners setups all have the yellow cross"`: each setup `meets topOriented ["yellow-edges"]`.
    - `"sune/antisune hold names the one yellow-up corner"`: `upSlots(setup, "CORNERS")` has length 1, and `c.hold` contains `SLOT_VI[thatSlot]`.
    - `"yellow-up corner counts match the hold"`:
      - h, pi: 0
      - headlights, t: 2 adjacent (slots differ by 1 or 3)
      - bowtie: 2 diagonal (slots differ by 2)
    - `"the seven OLL corner cases are distinct after any top turn"`:
      - The signature of a pattern is the orientation tuple of the pieces in the 4 top corner slots.
      - For every pair of cases and every AUF of one of them, the signatures differ.
    - `"a hold that says 'cách nào cũng được' works from every hold"`: for each case whose hold matches /cách nào cũng được/, `anyHold` is true.

- [ ] **Step 2: Run the tests and verify they fail**
  - Run: `npx vitest run tests/lesson-data.test.ts tests/cfop2.test.ts`
  - Expected: FAIL. `getLesson` ignores the method, or `cfop2-3x3.json` does not exist.

- [ ] **Step 3: Implement the course model and write the JSON**
  - Follow the Interfaces block and the tables above.
  - Write the `{slot}` holds from what the sune/antisune test computes. Fill in the real phrase; do not leave the placeholder.

- [ ] **Step 4: Run the tests and verify they pass**
  - Run: `npx vitest run tests/lesson-data.test.ts tests/cfop2.test.ts`
  - Expected: PASS.
  - If a formula fails the generic "reaches the goal" test, substitute a face-turn formula and ledger a Ruling.
  - Then run `npm test`. Expected: all green, including the voice test, which still iterates only the old lessons.

- [ ] **Step 5: Commit** — `feat(cfop): method model and the 2-look OLL layer`

### Task 2: The PLL layer

**Files:**
- Modify: `src/data/cfop2-3x3.json`, `tests/cfop2.test.ts`, `tests/lesson-data.test.ts` (EXPECTED_STEPS, SIDE_COLOR_STEPS)

**Interfaces:**
- **Consumes:** Task 1's helpers and `getLesson("3x3","cfop2")`.

**Layer `pll2`**
- `order: 4`, `title: "Hàng 3"`, `subtitle: "PLL · 2 bước"`, `say: "Hàng ba. Hai bước để xếp xong hàng ba."`
- Steps:

| Step | `pll-corners` "Góc về chỗ" | `pll-edges` "Cạnh về chỗ" |
|---|---|---|
| say | "Bước một. Đưa bốn góc vàng về đúng chỗ. Nếu bên nào cũng có hai góc giống màu thì bỏ qua bước này." | "Bước hai. Đưa bốn cạnh vàng về đúng chỗ là xong khối." |
| sideColors | true | true |
| sideNote | "Màu ở hình có thể khác khối của {you}: chỉ cần xem hai góc nào giống màu nhau." | "Màu ở hình có thể khác khối của {you}: xem cạnh có giống màu hai góc hai bên không." |
| thumb | "2d-ll" | "2d-ll" |
| focus | `{ regular: ["yellow-edges","yellow-corners"] }` | same |
| keep | white-edges, white-corners, middle-edges | same |
| goal | `solved` `["yellow-corners"]`, `allowAUF: true` | `solved` `["yellow-edges","yellow-corners"]`, `allowAUF: true` |
| goalShow | setup = inverse of the ua alg; regular: keep + yellow-corners; topOnly: yellow-edges | regular: everything, no setup |

- Cases (setup = inverse of the formula):

| step | id | name | alg | hold |
|---|---|---|---|---|
| pll-corners | adjacent | Hai góc kề | `R U R' U' R' F R2 U' R' U' R U R' F'` | "Một bên có hai góc giống màu: cầm bên đó ở bên trái" |
| pll-corners | diagonal | Hai góc chéo | `F R U' R' U' R U R' F' R U R' U' R' F R F'` | "Không bên nào có hai góc giống màu: cầm cách nào cũng được" |
| pll-edges | ua | Ba cạnh xoay phải | `R U' R U R U R U' R' U' R2` | "Một bên đã xong cả hàng: cầm bên đó ở phía sau. Cạnh phía trước cần sang bên phải" |
| pll-edges | ub | Ba cạnh xoay trái | `R2 U R U R' U' R' U' R' U R'` | "Một bên đã xong cả hàng: cầm bên đó ở phía sau. Cạnh phía trước cần sang bên trái" |
| pll-edges | h | Đổi chéo | `R2 U2 R U2 R2 U2 R2 U2 R U2 R2` | "Cạnh đối diện đổi chỗ cho nhau: cầm cách nào cũng được" |
| pll-edges | z | Đổi kề | `R' U' R U' R U R U' R' U R U R2 U' R'` | "Hai cặp cạnh kề đổi chỗ: cầm cho một cặp ở phía trước và bên {side}" |

- **`{side}`** is "phải" when the test finds the front edge swapping with slot 1, and "trái" when it swaps with slot 3.

- [ ] **Step 1: Write the failing tests**
  - **`tests/lesson-data.test.ts`:** add `pll2: ["pll-corners", "pll-edges"]` and put both steps in the cfop2 `SIDE_COLOR_STEPS`.
  - **`tests/cfop2.test.ts`:**
    - `"PLL setups have a full yellow top"`: each setup `meets topOriented ["yellow-edges","yellow-corners"]`.
    - `"PLL formulas keep the top yellow"`: after `setup + alg`, the top is still fully oriented.
    - `"pll-edges setups have the corners in place"`: `meets solved ["yellow-corners"] allowAUF`.
    - `"adjacent: the matching corners are on the left"`:
      - `shift(CORNERS,2) === shift(CORNERS,3)`, and no other adjacent slot pair (0,1), (1,2) or (3,0) matches.
      - The hold matches /bên trái/.
    - `"ua/ub: the finished side is at the back, front edge goes right/left"`:
      - With `s = shift(CORNERS,0)`: `shift(EDGES,2) === s`.
      - The target of the front edge, `(home(edge@0) − s) mod 4`, is 1 for ua and 3 for ub.
    - `"z: the hold names the side of the front pair"`: the front edge's target is 1 or 3, and the hold ends with "phải" or "trái" to match.
    - `"the four PLL edge cases are distinct"`: after an AUF that brings the corners home, the tuples of edge shifts differ pairwise.
    - Extend the any-hold test to these steps.

- [ ] **Step 2: Run the tests and verify they fail**
  - Run: `npx vitest run tests/lesson-data.test.ts tests/cfop2.test.ts`
  - Expected: FAIL, because `pll2` is missing.

- [ ] **Step 3: Add the `pll2` layer to `cfop2-3x3.json`** as in the tables, filling in `{side}` from the z test.

- [ ] **Step 4: Run the tests and verify they pass**
  - Run the same command. Expected: PASS. Ledger any formula substitution.
  - Then run `npm test`. Expected: all green.

- [ ] **Step 5: Commit** — `feat(cfop): the 2-look PLL layer`

### Task 3: Routes and the remembered method

**Files:**
- Modify: `src/router.ts`, `src/store.ts`, `tests/router.test.ts`, `tests/store.test.ts`

**Interfaces:**
- **Consumes:** `Method` and `getLesson(cube, method)`.
- **Produces:**
  - Routes carry `{ cube?: "2x2"; method?: "cfop2" }`, never both at once.
  - `methodOf(r: Route): Method`
  - `courseField(cube: CubeKind, method: Method = "basic")`, which returns one of `{}`, `{cube:"2x2"}` or `{method:"cfop2"}`. A 2×2 always gets `{cube:"2x2"}`.
  - `cubeField(cube)` stays and equals `courseField(cube)`.
  - `resolveRoute(r, store, lessonFor: (cube, method) => Lesson = getLesson)`
  - Store: `lastMethod(childId): Method`, which defaults to `"basic"` and turns any other stored value into `"basic"`, and `setLastMethod(childId, method)`. `removeChild` deletes the entry.

- [ ] **Step 1: Write the failing tests**
  - **`tests/router.test.ts`, `describe("cfop2 routes")`:**
    - The table `[route, hash]` round-trips: `layers` → `#/c/a1/cfop2`; `intro` card 3 → `#/c/a1/cfop2/intro/3`; `steps` `oll2` → `#/c/a1/cfop2/l/oll2`; and the cases and case hashes `…/l/oll2/s/oll-corners[/k/sune]`.
    - `methodOf` returns `"cfop2"` for these routes and `"basic"` for every route in the existing `routes` array, the 2×2 ones included.
    - Old routes never carry a `method` field.
    - `courseField("2x2","cfop2")` equals `{cube:"2x2"}`.
    - `#/c/a1/cfop2/2x2` and `#/c/a1/2x2/cfop2` parse to `{name:"children"}`.
    - Resolving looks ids up in the CFOP dễ lesson:
      - `#/c/<id>/cfop2/l/layer-3` → cfop2 `layers`.
      - `#/c/<id>/l/oll2` → basic `layers`.
      - `#/c/<id>/cfop2/l/layer-1/s/daisy/k/<a real daisy case id>` resolves to itself.
      - The cfop2 intro card 5 stays 5.
  - **`tests/store.test.ts`:**
    - `lastMethod` defaults to `"basic"`.
    - The value survives a reload with the same storage.
    - It is removed with the child: re-adding a child with a new id gets `"basic"`, and the persisted JSON no longer has the old id under `lastMethod`.
    - A stored `"weird"` value reads as `"basic"`.

- [ ] **Step 2: Run the tests and verify they fail**
  - Run: `npx vitest run tests/router.test.ts tests/store.test.ts`
  - Expected: FAIL.

- [ ] **Step 3: Implement**
  - Hash segment regex: `(\/2x2|\/cfop2)?` in both `INTRO_RE` and `RE`.
  - Every fallback route in `resolveRoute` spreads `courseField(cube, method)`.

- [ ] **Step 4: Run the tests and verify they pass**
  - Run the same command, then `npm test`. Expected: all green.

- [ ] **Step 5: Commit** — `feat(cfop): cfop2 routes and the remembered method`

### Task 4: Screens and the method switch

**Files:**
- Modify: `src/screens/{layers,steps,cases,case,intro,children}.ts`, `src/main.ts`, `src/styles.css`, `tests/cube-switch.test.ts`

**Interfaces:**
- **Consumes:** `courseField`, `methodOf` and the store's `lastMethod`/`setLastMethod`.
- **Produces:**
  - A trailing `method: Method = "basic"` on `renderLayers`, `renderIntro`, `renderSteps`, `renderCases` and `renderCase`, and on `layerRoute(layer, childId, cube, method)` and `shouldHighlightIntro(store, childId, cube, method)`.
  - `main.ts` passes `methodOf(r)`.

**Behaviour:**
- **`renderLayers`:**
  - It calls `setLastCube`, and when the cube is 3×3 it also calls `setLastMethod(childId, method)`.
  - The cube switch's 3×3 button navigates to `courseField("3x3", store.lastMethod(childId))`.
  - Under the cube switch, on 3×3 only, there is `div.method-switch[role=group][aria-label="Chọn cách giải"]` with the buttons "Cơ bản" and "CFOP dễ". The current one has `class="on"` and `aria-pressed="true"`. Pressing the other navigates to that method's `layers` route.
- **The other screens** spread `courseField(cube, method)` into every route. No screen other than `renderLayers` writes `lastMethod`.
- **`children.ts`:** tapping a person navigates to `courseField(lastCube, lastMethod)`.
- **`intro.ts`:**
  - The layer thumbnails and "Bắt đầu Tầng 1" use `getLesson(cube, method)`, so in CFOP dễ the last card shows four layers.
  - The turn card uses `facesInLesson(cube, method)`.
- **CSS:**
  - `.method-switch` shares the `.cube-switch` rule, with font-size 20px and `margin-top: -8px`.
  - `--l4: #ff9f43;` and `.layer-4 .card-num { background: var(--l4); }`.

- [ ] **Step 1: Write the failing tests** (`tests/cube-switch.test.ts`)
  - `tapAll` also skips `.method-switch` buttons.
  - `sweepRoutes(cube, method = "basic")` walks `getLesson(cube, method).layers` and passes the method to every render.
  - `"every link on a CFOP dễ screen stays in CFOP dễ"`: there are more than 30 child-scoped routes, and every one has `method === "cfop2"` and no `cube`.
  - `"links on basic 3x3 screens never carry a cube or method field"`: update the existing test.
  - `"the method switch shows on 3×3 only"`:
    - The labels are `["Cơ bản","CFOP dễ"]`, and "Cơ bản" has `.on`.
    - Clicking "CFOP dễ" navigates to `{name:"layers", childId, method:"cfop2"}`.
    - Rendering the cfop2 layers sets `lastMethod` to `"cfop2"` and puts `.on` on "CFOP dễ".
    - On 2×2 there is no `.method-switch`.
  - `"from 2×2, the 3×3 button returns to the last 3×3 method"`: with `setLastMethod("cfop2")`, render the 2×2 layers and click "▦ 3×3"; the route is `{name:"layers", childId, method:"cfop2"}`.
  - `"tapping a person opens their last cube and method"`.
  - `"a deep link into a CFOP dễ case does not change the remembered method"`: render the cfop2 cases and case screens; `lastMethod` stays `"basic"`.
  - `"shared layers show the same ⭐ in both methods"`:
    - Mark a `layer-1` case key learned, then render the basic and cfop2 layers.
    - The `layer-1` card's stars text is equal in both and not 0.
  - `"CFOP dễ intro ends at its layer 1"`: card 5, "Bắt đầu Tầng 1" → `{name:"steps", childId, layerId:"layer-1", method:"cfop2"}`.

- [ ] **Step 2: Run the tests and verify they fail**
  - Run: `npx vitest run tests/cube-switch.test.ts`
  - Expected: FAIL.

- [ ] **Step 3: Implement the screens, `main.ts` and the CSS** as described above.

- [ ] **Step 4: Run the tests and verify they pass**
  - Run the same command, then `npm test` and `npm run build`.
  - Expected: all green, and the build has no type errors.

- [ ] **Step 5: Commit** — `feat(cfop): method switch and CFOP dễ screens`

### Task 5: 2D last-layer thumbnails

**Files:**
- Modify: `src/cube/thumb.ts`, `src/screens/steps.ts`, `src/screens/cases.ts`, `src/styles.css`, `tests/cube-switch.test.ts`

**Interfaces:**
- **Produces:** `type ThumbStyle = "3d" | "2d-ll"` and `createThumb(setup, focus, view = "top", cube = "3x3", style: ThumbStyle = "3d")`.
- **For `"2d-ll"`:**
  - Construct the TwistyPlayer with `visualization: "experimental-2D-LL"`, the same setup, `alg: ""`, `controlPanel: "none"` and `background: "none"`, and no camera options.
  - Keep the `buildMask(focus, cube)` mask. Never use the `"OLL"`/`"PLL"` stickering presets.
  - Set `className` to `"thumb-cube thumb-2d"`.
- **Callers:**
  - `steps.ts` (the step card) and `cases.ts` (the case tiles) pass `step.thumb ?? "3d"`.
  - The goal picture, the intro and the big player stay 3D.

- [ ] **Step 1: Write the failing test**
  - The thumb mock records its arguments: `createThumb: (...a) => { thumbCalls.push(a); return div }`.
  - `"OLL/PLL tiles are 2D, everything else 3D"`:
    - Render the cases screen for each cfop2 step. Tile calls are those with `a[1] === step.focus`, and the goal-picture call is the one with `a[1] === step.goalShow.focus`.
    - For the oll2/pll2 steps, every tile call has `a[4] === "2d-ll"`, and the goal-picture call does not.
    - For the basic `layer-3` steps, no call has `"2d-ll"`.

- [ ] **Step 2: Run the test and verify it fails**
  - Run: `npx vitest run tests/cube-switch.test.ts`
  - Expected: FAIL.

- [ ] **Step 3: Implement**
  - In `.thumb-2d`, the tile picture is square and matches the 3D tile's height.
  - The step card keeps the 72 px column.

- [ ] **Step 4: Run the tests and verify they pass**
  - Run `npm test` and `npm run build`. Expected: all green.

- [ ] **Step 5: Commit** — `feat(cfop): 2D last-layer pictures on OLL/PLL steps`

### Task 6: Voice, browser check, deploy

**Files:**
- Modify: `src/voice/phrases.ts`, `src/voice/phrases.json`, `public/voice/*.mp3`, `tests/voice.test.ts`

- [ ] **Step 1: Write the failing test**
  - In `tests/voice.test.ts`: `"every CFOP dễ hold and step intro is spoken"`.
  - `allPhrases()` contains `caseHold(c)` for every case of `getLesson("3x3","cfop2")`, and `stepIntro(step, undefined, "3x3")` for its steps.

- [ ] **Step 2: Run it and verify it fails**
  - Run: `npx vitest run tests/voice.test.ts`
  - Expected: FAIL (the OLL/PLL holds are missing).

- [ ] **Step 3: Implement and record**
  - `allPhrases` loops over `COURSES` instead of `["3x3","2x2"]`.
  - Intro sentences stay keyed by cube, because CFOP dễ reuses the 3×3 cards.
  - Then run `npm run voice`, which writes `phrases.json` and records the new clips.

- [ ] **Step 4: Run the whole suite and the build**
  - Run `npm test` and `npm run build`.
  - Expected: all green; the voice test shows no missing or orphan clips.

- [ ] **Step 5: Browser check** on the running `vite preview` (port 4173), after `npm run build`. Check each of these:
  - The method switch appears under the cube switch on 3×3 only.
  - The CFOP dễ layers screen shows 4 cards, and layers 1–2 show the same ⭐ as Cơ bản.
  - "Dấu cộng vàng" tiles are 2D. In "Chữ L", the L sits at the top-left of the picture, which means the front is at the bottom (Review Focus 4).
  - The "Con cá" picture matches its hold.
  - The PLL "Hai góc kề" picture shows the matching pair on the left.
  - A CFOP dễ case page plays its formula in 3D with mirrors.
  - Going to 2×2 and back to 3×3 returns to CFOP dễ.

- [ ] **Step 6: Commit and deploy**
  - Commit: `feat(cfop): voice for CFOP dễ`
  - Push `main`, then wait for the Pages run to finish green.

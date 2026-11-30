# Cube Coach — CFOP methods for the 3×3 (design)

Date: 2026-11-30 · Status: approved approaches (A, groups as steps, 2D OLL/PLL pictures); awaiting approval of this document

## Intent

Cube Coach today teaches one 3×3 method, the beginner layer-by-layer method, and a separate 2×2 course. The user learned the 3×3 years ago with a different method. They remember the last step using "lots of R U" and the words OLL and PLL, so the method was CFOP. They want both versions in the app:

- **CFOP dễ (2-look).** The child's next step after the beginner method.
- **CFOP đủ (full).** For the user to practise.

The user will practise every version themself and decide which one suits the child ("tui sẽ tập hết và tìm cái phù hợp"). So all versions must be complete, correct and pleasant to drill, and none is hidden away.

## Goals

- The 3×3 gets a choice of method; 2×2 stays as it is.
- **Phase 1 (this design, built now):**
  - The method framework.
  - **CFOP dễ:** the beginner layers 1–2, then 2-look OLL and 2-look PLL.
- **Phase 2 (later, separate plans):**
  - **CFOP đủ:** cross, F2L in 41 cases, OLL in 57, PLL in 21.
  - Built in batches of F2L, OLL and PLL, on top of the phase 1 framework.
- Every existing link, ⭐ and setting keeps working byte for byte.

## Non-goals

- Teaching F2L in the CFOP dễ version. The user chose to keep the beginner layers 1–2 there.
- Timers, speed-solving statistics and scramble generation.
- Any change to the 2×2 course.

## Anti-goals

These would make it a failure even if it technically works:

- An algorithm that does not solve the case its picture shows, or a picture that does not match how the hold text says to hold the cube.
- Breaking old hashes or losing a child's ⭐.
- A method switch that confuses a 6–7-year-old, such as more than three buttons in a row on iPad, or tiny buttons.

## Approaches considered (the user picked A)

- **A — Method as its own layer next to the cube (chosen).**
  - When 3×3 is selected, a second row of buttons picks the method: "Cơ bản | CFOP dễ" in phase 1, plus "CFOP đủ" in phase 2. The 2×2 has no method row.
  - The route and hash gain an optional method segment.
- **B — Each method as another "cube" in the existing switch** ("3×3 | 2×2 | CFOP dễ | CFOP đủ").
  - Cheaper, but it mixes two ideas, and four buttons are cramped on iPad.
  - Rejected.

### Long case lists (phase 2, agreed now)

- **Screen flow:** keep the existing flow of layers, then steps, then cases. Each recognition group (for example OLL "Chữ L" or PLL "Chỉ đổi cạnh") becomes one **step**, so a page shows about 4–8 cases. No new screen is needed, and the iPad never renders dozens of 3D cubes at once.
- **OLL/PLL pictures:** in the full version, case pictures use a **2D top-down last-layer diagram**, which shows the rows on all four sides. cubing.js has a last-layer 2D visualisation; whether it works with the app's stickering masks is checked in phase 2.
- **F2L pictures:** F2L keeps the 3D thumbnails.
- **Unchanged:** the big case player stays 3D, with mirrors and voice, as today.

## Phase 1 design

### Methods, routes, storage

- **Method type.** `Method = "basic" | "cfop2"`; phase 2 adds `"cfop"`. A method applies only to the 3×3. A lesson is looked up by (cube, method). The 2×2 always uses its own lesson.
- **Route and hash.**
  - A 3×3 route may carry `method: "cfop2"`. If it is absent, the method is basic.
  - Hash: `#/c/<id>/cfop2`, `#/c/<id>/cfop2/l/…/s/…/k/…` and `#/c/<id>/cfop2/intro/<n>`.
  - Basic hashes are unchanged, and `/2x2` hashes are unchanged.
  - `resolveRoute` looks ids up in the lesson of the route's cube and method.
- **⭐ keys.**
  - 3×3 keys stay unprefixed (`layerId/stepId/caseId`).
  - CFOP dễ **reuses the beginner `layer-1` and `layer-2` objects as they are**, so the same keys, and the same ⭐, appear in both methods. A child who has learned the beginner layers does not have to earn those stars again.
  - The new CFOP dễ layers have ids that no other 3×3 method uses (`oll2`, `pll2`). A test checks that layer ids are unique across all 3×3 methods, apart from the deliberately shared ones.
- **Remembered method.** The store remembers the last method per child (`lastMethod`, default basic), next to `lastCube`. Choosing a person on the start screen opens their last cube and method. Removing a child deletes the entry.

### Method switch (layers screen)

- **Placement:** directly under the cube switch, only when the 3×3 is selected.
- **Buttons:** the same pill style, "Cơ bản | CFOP dễ". The selected button is highlighted, and each button is at least 52 px tall.
- **Switching:** pressing a button goes to that method's layers screen.
- **"Làm quen":** the card shows in every 3×3 method and opens the same five 3×3 cards. The intro route carries the method, so the last card's "start layer 1" stays in the chosen method.

### CFOP dễ lesson content

- **Layers:**
  1. Tầng 1 and Tầng 2: the beginner layers, shared.
  2. **OLL – Mặt vàng** (id `oll2`), with two steps.
  3. **PLL – Hàng bên** (id `pll2`), with two steps.
- **Formulas:** only R L U D F B moves, because the move parser has no wide, slice or rotation moves. Every formula below is a proposal. The plan's tests prove each one: it keeps the first two layers, its setup (the inverse of the formula unless stated) is not already solved, and it reaches the step's goal. A formula that fails is replaced by an equivalent face-turn formula, and the change is recorded.
- **Hold texts:** say exactly where the recognisable feature must be, and the picture must show that same hold. If a case needs the top turned first, the hold says so, as the existing cases do.

**Step `oll-cross` — "Dấu cộng vàng"**
- Goal: `topOriented` on yellow edges. Keep: white edges, white corners and middle edges. Focus: yellow edges shown top-only, like the beginner yellow-cross step.

| Case | Name | Formula |
|---|---|---|
| dot | Chấm | `F R U R' U' F' U2 F U R U' R' F'` (verify the U2; adjust if needed) |
| L | Chữ L | `F U R U' R' F'`, with the L at back-left |
| line | Đường thẳng | `F R U R' U' F'`, with the line left–right |

**Step `oll-corners` — "Mặt vàng"**
- Goal: `topOriented` on yellow edges and yellow corners. Same keep as above. Focus: yellow top-only.

| Case | Name | Formula |
|---|---|---|
| sune | Con cá | `R U R' U R U2 R'` |
| antisune | Con cá ngược | `R U2 R' U' R U' R'` |
| h | Hai cặp mắt | `R U R' U R U' R' U R U2 R'` |
| pi | Cái bàn | `R U2 R2 U' R2 U' R2 U2 R` |
| headlights | Đèn pha | `R2 D R' U2 R D' R' U2 R'` |
| t | Chữ T | `L F R' F' L' F R F'` |
| bowtie | Cái nơ | `R' F R B' R' F' R B` |

- A test checks that the seven setups are seven different cases: no two match after any top turn.

**Step `pll-corners` — "Góc về chỗ"**
- Goal: yellow corners `solved` with `allowAUF`. Keep: the first two layers and the yellow top orientation. Focus: everything coloured.

| Case | Name | Formula |
|---|---|---|
| adjacent | Hai góc kề | `R U R' U' R' F R2 U' R' U' R U R' F'` (T-perm), with the matching pair of corners on the left |
| diagonal | Hai góc chéo | `F R U' R' U' R U R' F' R U R' U' R' F R F'` (Y-perm) |

- The step's intro sentence says that if every side already shows a matching pair of corners, the child skips this step.

**Step `pll-edges` — "Cạnh về chỗ"**
- Goal: everything `solved` with `allowAUF`. Focus: everything coloured.

| Case | Name | Formula |
|---|---|---|
| ua | Ba cạnh xoay phải | `R U' R U R U R U' R' U' R2`, with the finished side at the back |
| ub | Ba cạnh xoay trái | `R2 U R U R' U' R' U' R' U R'`, with the finished side at the back |
| h | Đổi chéo | `R2 U2 R U2 R2 U2 R2 U2 R U2 R2` |
| z | Đổi kề | `R' U' R U' R U R U' R' U R U R2 U' R'` |

- A test checks that ua, ub, h and z are four different cases.

### Pictures, voice, mirrors

- **Case pictures on the OLL/PLL steps are 2D** (the user chose this). They are drawn top-down with the side rows of all four sides, using cubing.js `visualization: "experimental-2D-LL"`.
  - **Why:** the builder check found that a 3D thumbnail shows only the top, front and right. Several holds put the deciding feature on the left or the back: the corner pair of "Hai góc kề", and the finished side of ua and ub. The user chose to bring the phase 2 2D pictures forward instead.
  - **Verified in a spike:** the 2D-LL view renders the z2-oriented 3×3 with the yellow top and all four side rows. The colour mask must be the app's own `buildMask`. The cubing.js `"OLL"` stickering preset assumes white on top and dims the wrong pieces, so it must not be used.
  - **Who chooses the view:** a step chooses its thumbnail view through a new optional `Step.thumb?: "3d" | "2d-ll"` (default `"3d"`). OLL and PLL steps set `"2d-ll"`. The beginner and 2×2 steps are unchanged.
- **Unchanged parts:** the goal picture ("🎯 Xong bước này"), the big case player, mirrors and voice stay 3D and work as today.

### Remembering the method (builder-check answers, my calls)

- Pressing 3×3 in the cube switch opens the child's last 3×3 method.
- The method is saved only when the layers screen is drawn, the same rule as `lastCube`. A deep link into a CFOP dễ case does not change it.
- **New sentences:** step titles, says, case names, holds and side notes are recorded with `npm run voice`. `tests/voice.test.ts` must stay green.
- **Wording:** copy uses the beginner course's words (mặt, góc, cạnh, hàng, tâm). It says "công thức", not "thuật toán", and avoids English jargon in spoken text. "OLL" and "PLL" may appear in layer subtitles only.

### Tests (phase 1)

- **Lesson data:** the existing per-lesson data tests run over every (cube, method) lesson. They cover structure, each case's setup and formula, and "setup not already finished".
- **Distinct cases:** the OLL corner cases are distinct, and so are the PLL edge cases.
- **Layer ids:** unique across 3×3 methods, except the shared ones.
- **Router:** round-trips for `cfop2` hashes. Every old hash parses exactly as before.
- **Store:** `lastMethod` defaults to basic, and is removed together with the child.
- **Screens:** the method switch shows on 3×3 only; navigation inside CFOP dễ keeps `method: "cfop2"` on every route; the shared layers show the same ⭐ count in both methods.

## Left to the builder

- **Exact hold, say and note wording,** within the rules above.
- **Formula substitutions** where a proposal fails its test, using face turns only and recording each change.
- **Internal naming:** for example, whether "course" becomes a type or (cube, method) is passed as a pair.

## Phase 2 notes

These are recorded now so that phase 2 does not reopen them:

- Groups become steps, as described above.
- OLL and PLL use the 2D last-layer pictures (already built in phase 1 through `Step.thumb`); F2L uses 3D pictures.
- Full OLL and PLL need wide, slice and rotation moves (r, f, M, x, y), or long face-turn substitutes. Extending the move parser, the move chips and the voice is phase 2's first decision.

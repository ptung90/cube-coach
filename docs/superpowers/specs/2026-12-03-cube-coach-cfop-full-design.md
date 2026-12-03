# Cube Coach — CFOP đủ and the step bar

Date: 2026-12-03. Follows `2026-11-30-cube-coach-cfop-design.md` (phase 1, CFOP dễ). This is its phase 2.

## Intent

The parent wants to practise full CFOP themself, next to "Cơ bản" and "CFOP dễ", to judge which method suits the child ("tui sẽ tập hết và tìm cái phù hợp"). For this phase the formulas are what matter: "cần công thức là được". The parent will drill many cases, so moving between steps must be quick. Today it takes up to three taps back and three in to reach another step.

## Goals

- **A third 3×3 method, "CFOP đủ"** (`Method = "cfop"`), with four layers:
  - Cross · Dấu thập (shared with Cơ bản).
  - F2L: 41 cases.
  - PLL: 21 cases.
  - OLL: 57 cases.
- **Standard formulas**, written as speedcubers write them, including wide, slice and rotation moves (r, M, x…).
- **The picture is the hold.** Each case picture is made by running its own formula backwards, so a cube that matches the picture is in the right place for the formula.
- **A step bar** on the steps, cases and case screens, in all three methods. It reaches any step in one or two taps, and offers "Bước tiếp" once a step is finished.
- **Batches.** Ship in three batches, F2L, then PLL, then OLL, each deployed when done so the parent can practise.

## Non-goals

- No voice for CFOP đủ: no clips are recorded, and its pages show no speaker buttons. Cơ bản and CFOP dễ keep their voice unchanged.
- No per-case hand-written hold sentences in CFOP đủ.
- No timer, no scrambles, no algorithm choice per case (one formula per case).
- No change to the 2×2.

## Anti-goals

- Any existing link, ⭐ or setting that stops working. Old hashes, `cfop2` hashes and ⭐ keys must behave byte for byte as today.
- A picture that does not match its formula. That would teach a wrong formula, which is worse than having no case at all.
- Cơ bản or CFOP dễ getting slower or more cluttered for the child.

## Constraints

- Stack unchanged: Vite, vanilla TypeScript, vitest, cubing@0.66.1. iPad Safari is the target.
- `ORIENT = "z2"`: yellow on top, white on the bottom. Formulas are written in the held frame, as today.
- Never set CSS `display` on `twisty-player`.
- Source files use LF.
- Commits use the noreply identity already in use.
- Pushing `main` deploys, and is authorized for finished batches.

## Approaches considered

**Move set.**
- **Chosen by the parent: add wide, slice and rotation moves** (r l f u d b, M E S, x y z, with ' and 2). Formulas then match what is online and in videos, are shorter, and are kinder to the fingers.
- Rejected: R L U D F B only. No parser work, but many formulas become long and unfamiliar.
- **Checked:** cubing.js's 3×3 puzzle accepts all of these moves.

**Hold guidance (119 cases).**
- **Chosen: the picture is the hold**, with one generic hold sentence per step.
- Rejected:
  - A hand-written sentence per case: error-prone at this size.
  - Templated sentences checked by tests: workable, but unnecessary once there is no voice.

**Navigation.**
- **Chosen: a two-row step bar under the header** (layers, then the steps of one layer).
- Rejected:
  - A full step list in one row: CFOP đủ has about 26 steps, too many to scan.
  - A separate "map" screen: it adds a tap, and the parent asked for fewer.

**Placement of the method.**
- Settled in phase 1: a third button in the method switch, "Cơ bản | CFOP dễ | CFOP đủ".

## Design

### Method and routes

- `Method = "basic" | "cfop2" | "cfop"`. A route may carry `method: "cfop"`, and its hash segment is `/cfop`, exactly like `/cfop2`.
  - Example: `#/c/<id>/cfop/l/oll/s/oll-dot/k/oll-1`.
- `lastMethod` may now be `"cfop"`.
- The method switch shows three buttons with the same styling. They must fit side by side on an iPad in portrait.

### Lesson content

**Naming rule (the parent's choice).**
- Every name uses the international standard term. The Vietnamese is a note beside it, written `<standard> · <Vietnamese>`, for example "Lightning · Tia chớp".
- This covers layer titles, step (group) titles and case names in CFOP đủ.
- Hold sentences and move labels stay in Vietnamese: they are instructions, not names.
- Cơ bản and CFOP dễ keep their Vietnamese names for the child.

**Layer `layer-1`, "Cross · Dấu thập".**
- Reuses the beginner `layer-1` id with only its `daisy` and `white-cross` steps, with the same ids and content. So ⭐ on those steps is shared with Cơ bản.
- In CFOP đủ only, the layer and step titles follow the naming rule: "Daisy · Bông hoa" and "Cross · Dấu cộng trắng". This uses a copy of the steps with new titles, as phase 1 did with `undim`. The ids are unchanged.
- The beginner "Góc trắng" step is not part of CFOP: F2L places the white corners.

**Layer `f2l`, "F2L · Ghép cặp".**
- Every formula inserts the pair into the **front-right slot**, and keeps the cross and the other three slots solved.
- **Steps,** grouped by where the pair's two pieces are (the top layer may be turned freely):

  | Step | Corner | Edge | Cases |
  |---|---|---|---|
  | White up · Trắng nhìn lên | top, white facing up | top | 8 |
  | White right · Trắng nhìn phải | top, white facing right | top | 8 |
  | White front · Trắng nhìn trước | top, white facing front | top | 8 |
  | Edge in slot · Cạnh trong khe | top | in the slot | 6 |
  | Corner in slot · Góc trong khe | in the slot | top | 6 |
  | Both in slot · Cả hai trong khe | in the slot | in the slot, wrong | 5 |

  Total 41.
- Step hold text: "Quay cả khối cho khe cần làm về phía trước bên phải, rồi xoay mặt trên cho giống hình."
- **Pictures are 3D thumbnails**, as now:
  - Full colour: the cross, the other three slots, and the pair.
  - Grey: the other top-layer pieces.
  - The only coloured pieces on top are therefore the pair.
- **Goal:** the cross and all four slots solved.

**Layer `pll`, "PLL · Hàng 3".**
- **Steps:**

  | Step | Cases |
  |---|---|
  | Edges only (EPLL) · Chỉ đổi cạnh | Ua, Ub, H, Z |
  | Corners only · Chỉ đổi góc | Aa, Ab, E |
  | Adjacent swap · Hai góc kề | T, F, Ja, Jb, Ra, Rb |
  | G perms · Nhóm G | Ga, Gb, Gc, Gd |
  | Diagonal swap · Hai góc chéo | V, Y, Na, Nb |

  Total 21.
- 2D last-layer pictures (`thumb: "2d-ll"`), all sides coloured.
- Step hold text: "Xoay mặt trên cho các dải màu giống hình. Màu trên khối có thể khác hình, chỉ cần chỗ nào giống màu nhau thì khớp."
- **Goal:** the whole cube solved; a final top turn is allowed.

**Layer `oll`, "OLL · Mặt vàng".**
- **Steps,** using the standard shape groups and numbers:

  | Step | Cases |
  |---|---|
  | Dot · Dấu chấm | 1 2 3 4 17 18 19 20 |
  | Cross (OCLL) · Dấu cộng | 21–27 |
  | Corners oriented · Góc xong | 28 57 |
  | I-shape · Chữ I | 51 52 55 56 |
  | Lightning · Tia chớp | 7 8 11 12 39 40 |
  | Square · Hình vuông | 5 6 |
  | Fish · Con cá | 9 10 35 37 |
  | W-shape · Chữ W | 36 38 |
  | P-shape · Chữ P | 31 32 43 44 |
  | T-shape · Chữ T | 33 45 |
  | C-shape · Chữ C | 34 46 |
  | L-shape · Chữ L | 47 48 49 50 53 54 |
  | Awkward · Lệch | 29 30 41 42 |
  | Knight move · Mã nhảy | 13 14 15 16 |

  Total 57.
- 2D last-layer pictures. Yellow in colour; the side colours are not needed for OLL and are grey.
- Step hold text: "Xoay mặt trên cho phần vàng giống hình."
- **Goal:** the top all yellow, and the first two layers kept.
- **Order on the layers screen: Cross, F2L, OLL, PLL** (solving order). Building order is different: F2L, then PLL, then OLL.

**Case names.**
- **Standard names:**
  - "T-perm", "Ua-perm", "Ga-perm".
  - "OLL 27".
  - "F2L 5".
- Well-known nicknames are added in brackets: "OLL 27 (Sune)", "OLL 26 (Antisune)", "OLL 21 (H)", "OLL 22 (Pi)".
- **No Vietnamese note on a case.** The step title already carries one, and a note per case would crowd the tiles.
- **Numbering:**
  - OLL and PLL use the standard numbers and names.
  - F2L uses the common 1–41 numbering (SpeedSolving wiki / J Perm). The plan pins each case's number, and the steps above list their cases by those numbers.

**One formula per case.**
- A widely taught, finger-friendly formula from the standard sets.
- Rotations (x y z) may appear inside a formula, but each formula must end with the whole cube back in its starting orientation (see Tests).
- A formula that would start with a y rotation is written without it, because the hold already tells the user how to turn the cube.

### Moves

- `parseAlg` accepts:
  - Face turns: R L U D F B.
  - Wide turns: r l u d f b, and the `Rw` form.
  - Slices: M E S.
  - Rotations: x y z.
  - Each with `'`, `2` or `2'`.
- `invertAlg`, the move chips, arrows and Vietnamese labels cover all of them.
- **Labels.** Text only; no voice is needed for these moves. Each label names what turns and which way, in the held frame and in the same style as today:
  - "Phải 2 lớp lên".
  - "Giữa xuống" (M turns like L).
  - "Lật cả khối lên" (x turns like R).
  - "Quay cả khối qua trái" (y turns like U).
  - The builder writes the rest in the same style.
- **Arrows** follow the face they turn like. Rotations get a distinct mark so they read as "whole cube", not "one layer".
- The case player, stepper and mirrors must animate every one of these moves.

### The picture is the hold

- Every CFOP đủ case's setup is the inverse of its formula, so the step pictures, the 3D player's start and the formula agree by construction.
- Generic holds live on the step. Every case in the step shows the step's hold text; how it is stored is the builder's call.

### No voice in CFOP đủ

- `allPhrases` skips the CFOP đủ course, so `npm run voice` records nothing new.
- The voice test covers Cơ bản and CFOP dễ only.
- On CFOP đủ pages:
  - Speaker buttons are hidden.
  - Nothing is spoken automatically.
- The step bar is silent in every method.

### The step bar

Shown under the header on the steps, cases and case screens, in all three 3×3 methods and on the 2×2:

```
‹  L-shape · Chữ L                              🐯
[Cross] [F2L] [●OLL] [PLL]
 Dot · Cross · Corners oriented · … · L-shape ● · …   → (scrolls sideways)
```

- **Top row: the layers** of the current course. The current layer is highlighted.
  - Tapping a layer only switches the second row to that layer's steps; it does not navigate.
- **Second row: the steps** of the selected layer, scrolling sideways.
  - The current step is highlighted and scrolled into view on load.
  - Tapping a step opens its cases screen.
  - A layer with one step still shows that one step.
- **Size:** touch targets at least 44px tall, the same visual language as the method switch, and together no taller than about 110px so the case player keeps its room.
- **Chip text:** in CFOP đủ the chips show only the standard term ("Lightning"), to keep the rows short. The header and the step cards show the full "Lightning · Tia chớp". In the other methods the chips show the existing Vietnamese titles.
- The `‹` back button keeps going up one level, as today.
- **"Bước tiếp" on the case screen,** once the formula has been played to the end:
  - **CFOP đủ:** the "Tiếp" button goes to the next case in the step. After the last case of a step it becomes "Bước tiếp: <next step title> ›". After the last step of a layer it names the next layer's first step. After the last step of the last layer it is not shown.
  - **Cơ bản, CFOP dễ and 2×2:** the case screen is unchanged. Cases with `next` keep today's "Tiếp: <case>" button, and no "Bước tiếp" button is added. The next step is one tap away in the step bar.
  - **Why (builder's call):** in several beginner steps a case handles one piece and is repeated (`daisy`, `white-corners`, `middle-edges`, and 2×2 `white-corners`). A "Bước tiếp" button after one piece would tell the child to move on with pieces still left, and the last case of a step is not always the one that finishes it (`yellow-corners-twist` ends with "demo"). In CFOP đủ every case is a complete, separate drill, so the sequential rule is safe there.

### ⭐ and progress

- New layer ids (`f2l`, `oll`, `pll`) give CFOP đủ its own ⭐, separate from CFOP dễ (`oll2`, `pll2`).
- The Cross layer's steps (`daisy`, `white-cross`) share ⭐ with Cơ bản.
- The key format is unchanged.

## Tests (beyond what exists)

**Every CFOP đủ case:**
- Its setup is not already at the step's goal.
- Formula from setup reaches the goal.
- Earlier layers are kept: the cross for F2L; the cross and F2L for OLL and PLL.
- All six centres are back home: the formula's net rotation and slice effect is zero.

**Completeness:**
- **F2L:** the 41 setups are 41 distinct front-right-pair states, up to a top turn, and none is solved.
- **OLL:** the 57 setups give 57 distinct top-orientation patterns, up to a top turn, and none is all-yellow.
- **PLL:** the 21 setups are 21 distinct permutation classes, up to a top turn before and after, and none is solved.
- Counts per step match the tables above.

**Moves:**
- The parser round-trips every move kind.
- `invertAlg` of each kind, applied after the move, gives the identity.
- Every move has a label and an arrow.

**Navigation:**
- Routes and hashes for `cfop` round-trip, and old hashes are unchanged.
- The step bar:
  - Lists the course's layers and the selected layer's steps.
  - Highlights the current ones.
  - Tapping a layer chip does not navigate.
  - Tapping a step navigates to its cases.
- "Bước tiếp" follows the rule above in CFOP đủ. The case screens of the other methods render no "Bước tiếp".

**Voice:** CFOP đủ adds no phrases. Its pages render no speaker buttons.

## Delivery

1. **Batch 1:**
   - Method `cfop`, the three-button switch and the new moves.
   - The step bar for all methods, and "Bước tiếp".
   - The Cross and F2L layers.
   - Deploy.
2. **Batch 2:** the PLL layer. Deploy.
3. **Batch 3:** the OLL layer. Deploy.

Until a batch lands, its layer is simply absent from CFOP đủ.

## Builder notes (from the review)

- **Which tests do the work.** Because a setup is the inverse of its formula, "reaches the goal" and "keeps earlier layers" hold by construction. The completeness and centres tests are the real checks of the formulas.
- **No leading y in F2L.** F2L formulas are chosen without a leading rotation, so every insertion goes into the front-right slot. The completeness test catches mistakes.
- **All of CFOP đủ is silent,** including the shared Cross pages and the "Làm quen" cards when opened from CFOP đủ.
- **Ids are permanent.** Step and case ids chosen in batch 1–3 become ⭐ keys and must not change later. Use `oll-<group>` / `oll-<n>`, `pll-<group>` / `pll-<name>`, `f2l-<group>` / `f2l-<n>`.
- **Code points to update:**
  - The router must match `/cfop2` before `/cfop`.
  - `store.lastMethod` must accept `"cfop"`.
  - `facesInLesson` reads `Move.face`, so it must cope with the new move kinds.

## Left to the builder

- The exact formula for each case, from the standard sets, kept only if its tests pass.
- Wording of the remaining move labels, in the style above.
- How the step hold text is stored.
- The step bar's visual details, within the size limits above.
- Piece selectors for "the front-right pair" and for the F2L slots.

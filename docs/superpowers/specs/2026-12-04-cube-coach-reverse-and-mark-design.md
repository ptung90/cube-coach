# Cube Coach: reverse formula and marked pieces — design

Approved in conversation 2026-12-04 ("ok"). Applies to the case page of every course (3×3 beginner, CFOP, CFOP đủ, 2×2).

## Why

The parent (and the kids) want to drill one case over and over and *watch* it: run the formula, run it backwards to get the case back, run it again — while following one or two pieces with their eyes.

## Goals

1. **Reverse formula.** Under the move strip, a second strip with the inverse formula (`R U R' U'` → `U R U' R'`). It unlocks once the formula has been played to the end. Playing it is move by move exactly like the forward formula (big arrow, move name, chips that light up and can be tapped). At its end the cube shows the case picture again.
2. **Marked pieces.** Every piece except the marked ones is shown darker; marked pieces keep full colour, so they stand out while the cube turns (in the mirrors too).
   - **Tap:** tapping a piece on the 3D cube toggles its mark. Several pieces may be marked.
   - **Suggest:** a "💡 Gợi ý" pill; on, it marks the pieces the app suggests for this case; off, it clears all marks.

## Non-goals / anti-goals

- No outline / glow effect (option B was declined: it would rely on cubing.js rendering internals).
- No adjustable dim level: the library offers fixed levels only; "dim" was chosen by the user after seeing it next to "ignored" (grey).
- No hand-written suggestion data per case (≈200 cases); suggestions are computed.
- Dragging to rotate the view must keep working exactly as now.

## Decisions (agreed)

- **Look:** non-marked pieces use the facelet mask `dim`. Pieces that the step's focus already shows grey (`ignored`) or top-only stay as they are — so with marks there are three tiers: marked (full colour), other focused pieces (dim), unrelated pieces (grey). Centres are dimmed too. With no marks, the mask is exactly today's `buildMask(step.focus)`.
  - *(Builder-check call)* Marking means "not dimmed": a marked piece keeps its focus look (regular stays regular, top-only stays top-only, so OLL still hides side colours), except a grey (`ignored`) piece, which becomes regular when marked so a tapped grey piece is visible. Unmarked top-only pieces show their one sticker dimmed.
- **Tap detection (approach B):** 26 invisible boxes (8 for the 2×2), one per *slot*, added as children of the puzzle's three.js object (`experimentalCurrentThreeJSPuzzleObject`), raycast with the vantage camera. A hit slot is turned into a piece identity by looking up the current `KPattern` (`applyFromStart(setup + played moves)`): `patternData[orbit].pieces[slot]`. Rejected approach A: raycasting cubing.js's own cubie meshes and reading its private fields.
- **Tap vs drag:** a pointer-up counts as a tap only if the pointer moved < 8 px since pointer-down. Taps are ignored while a move is animating. Centres cannot be marked.
- **Marks follow pieces:** the stickering mask is indexed by piece identity, so a marked piece keeps its colour wherever it moves, through forward and reverse playback.
- **Suggestions:** the goal of the case (`case.goal ?? step.goal`) applied to the case picture (`applyFromStart(caseSetup(c))`); suggested = goal pieces that do not yet meet it:
  - `topOriented`: pieces not in a top slot with orientation 0;
  - `solved` / `permuted`: pieces not in their home slot (and, for `solved`, not orientation 0); with `allowAUF`, use the AUF (`""`, `U`, `U2`, `U'`) that leaves the fewest wrong pieces.
  Examples: OLL → the yellow pieces not facing up; PLL → the swapped pieces; CFOP đủ F2L → the pair.
  *(Builder-check call)* The suggestion uses the goal alone, not clipped to the focus (goal pieces are focused pieces in today's data). If it is empty (a case that already meets its goal), the pill turns on and nothing is marked; no special state.
- **Suggest pill state** is remembered across cases and visits (`settings.hint`, like `settings.mirror`); default **off**. When on, each case opens with its suggestion marked; taps then add/remove on top. Turning it off clears all marks. With the pill off, marks are cleared when leaving the case.
  *(Builder-check call)* One set of marks. Turning the pill on *replaces* the current marks with the suggestion; a new case always starts fresh (its suggestion if the pill is on, nothing otherwise).
- **Reverse playback** is one continuous sequence: `moves = alg ++ invert(alg)`, length 2n.
  - Forward row = moves 1..n, reverse row = moves n+1..2n, each its own chip row; the reverse row is greyed and not tappable while index < n.
  - ⏭ at index n continues into the reverse row; ⏭ is disabled at 2n.
  - ▶ plays to the end of the row the cube is in: index < n → to n; n < index < 2n → to 2n; at n or 2n (or 0) → from 0 to n (as today, "play again").
  - ⏮ / ↺ as today (↺ → 0).
  - "Tiếp" (next case) and the ⭐ behave as today, keyed to the forward formula: the next button shows once index ≥ n.
  - The "finished" colour of the move panel shows at index n only; at 2n the panel says the case is back (e.g. "Về lại hình ban đầu").
  - Voice (non-silent courses): reverse moves are spoken like forward moves; no praise at 2n; the repeat intro ("Điệu lắc tay…") only before move 1. Chips of a repeat formula are grouped by the unit in both rows.

## Constraints

- Vanilla TS, cubing@0.66.1 (pinned), three via cubing's dependency; no new dependencies.
- Never set CSS `display` on `twisty-player`.
- iPad Safari is the target: pointer events, no hover.
- Silent course (CFOP đủ) stays silent.
- The page must fit at 375 px with no horizontal scroll; the 💡 pill must not collide with "Gương" / "Về góc chuẩn".

## Left to the builder

- Slot centre coordinates for the boxes (3×3: cubing.js puts U at +y, F at +z, R at +x; confirm spacing and the 2×2 scale in the browser).
- Where the 💡 pill sits in the cube box (suggested: top-left), its exact text ("💡 Gợi ý: bật/tắt").
- How the controller exposes "animating" (e.g. a busy-until timestamp from `moveMs`).
- Code layout (e.g. `src/cube/marks.ts` for suggestion + mask, `src/cube/pick.ts` for raycasting).

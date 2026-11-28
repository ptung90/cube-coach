# Cube Coach "Làm quen" + Goal Pictures Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a 5-card picture-first intro before Tầng 1 and a "🎯 Xong bước này" goal picture on every step's case grid, so a beginner can learn without an adult.

**Architecture:** Goal pictures are data (`goalShow` per step in the lesson JSON), verified against each step's `goal` with the existing kpuzzle predicates and drawn with `createThumb`. The intro is a new hash route `#/c/<child>/intro/<n>` rendered by `src/screens/intro.ts`; its big cube is driven by a small tested driver (absolute commands, like the case controller). Every new spoken sentence is built in `src/voice/phrases.ts` and recorded with `npm run voice`.

**Tech Stack:** Vite 8, TypeScript, vitest 5, cubing@0.66.1 (`TwistyPlayer`, kpuzzle), edge-tts (Python) for clips.

**Spec:** `docs/superpowers/specs/2026-11-28-cube-coach-intro-design.md`

## Global Constraints

- Mostly pictures: on-screen text per card ≤ about 10 words; each card speaks one sentence.
- Every spoken sentence goes through `src/voice/phrases.ts`, has a recorded clip (`npm run voice`), and never contains a person's name; use `{you}`/`{You}` via `youSay` so both "con" and "bạn" are recorded.
- Never set CSS `display` on `twisty-player`.
- At most about 5 live 3D cubes per screen.
- localStorage key stays `cube-coach:v1`; no new required fields.
- Existing flow (layers → steps → cases → case) must not change or slow down.
- Commit format: `type: description`.

## Review Focus

1. Malformed intro hash (`/intro/0`, `/intro/6`, `/intro/abc`) → card 1, never a blank screen. (Task 3 test)
2. Leaving an intro card while its cube animates (card 2 auto-play, card 4 turns) → no timers or errors left behind. (Task 4 test: `destroy` cancels)
3. Fast repeated taps on card 4 turn buttons → cube state equals all tapped moves in order, nothing dropped. (Task 4 test)
4. "Góc vàng về chỗ" goal picture must not show a solved top (corners placed, not twisted right). (Task 1 test)
5. A person who already has ⭐ must not see the pulsing "Làm quen" card; a new person must. (Task 3 test via `shouldHighlightIntro`)

---

### Task 1: Goal pictures as data

**Files:**
- Modify: `src/data/types.ts` (Step), `src/data/beginner-3x3.json` (each step), `src/cube/thumb.ts`
- Test: `tests/lesson-data.test.ts`

**Interfaces:**
- Produces: `Step.goalShow: { setup?: string; focus: Focus; view?: "top" | "bottom" }`; `createThumb(setup: string, focus: Focus, view?: "top" | "bottom"): TwistyPlayer` (bottom = camera latitude −50, longitude 30).

- [ ] **Step 1: Write the failing tests** in `tests/lesson-data.test.ts`:

```ts
describe("goal pictures", () => {
  const steps = lesson.layers.flatMap((l) => l.steps);
  test.each(steps.map((s) => [s.id, s] as const))("%s: picture meets the step goal", async (_id, s) => {
    expect(await meets(await applyFromStart(s.goalShow.setup ?? ""), s.goal)).toBe(true);
  });
  test.each(steps.map((s) => [s.id, s] as const))("%s: every goal piece is coloured", (_id, s) => {
    const shown = resolvePieces([...s.goalShow.focus.regular, ...(s.goalShow.focus.topOnly ?? [])]);
    for (const p of resolvePieces(s.goal.pieces)) expect(shown).toContainEqual(p);
  });
  test("pieces finished in earlier steps stay coloured (cumulative)", () => {
    for (let i = 1; i < steps.length; i++) {
      const before = resolvePieces(steps[i - 1].goalShow.focus.regular);
      const now = resolvePieces([...steps[i].goalShow.focus.regular, ...(steps[i].goalShow.focus.topOnly ?? [])]);
      for (const p of before) expect(now).toContainEqual(p);
    }
  });
  test("yellow corners placed but not yet twisted", async () => {
    const s = steps.find((x) => x.id === "yellow-corners-place")!;
    const p = await applyFromStart(s.goalShow.setup ?? "");
    expect(await meets(p, { kind: "solved", pieces: ["yellow-corners"] })).toBe(false);
  });
  test("white steps are seen from below, the rest from above", () => {
    const bottom = steps.filter((s) => s.goalShow.view === "bottom").map((s) => s.id);
    expect(bottom).toEqual(["white-cross", "white-corners", "middle-edges"]);
  });
});
```

- [ ] **Step 2: Run** `npx vitest run tests/lesson-data.test.ts` — Expected: FAIL (`goalShow` undefined / type error).

- [ ] **Step 3: Add `goalShow` to the `Step` type and to every step in the JSON**, values from spec §5:

| step | setup | focus | view |
|---|---|---|---|
| daisy | `F2 R2 B2 L2` | regular white-edges | top |
| white-cross | — | regular white-edges | bottom |
| white-corners | — | regular white-edges, white-corners | bottom |
| middle-edges | — | regular white-edges, white-corners, middle-edges | bottom |
| yellow-cross | — | regular the 3 lower groups; topOnly yellow-edges | top |
| yellow-edges | — | regular lower groups + yellow-edges | top |
| yellow-corners-place | `invertAlg` of the twist step's `demo` case alg (compute once, paste the result) | regular all 5 groups | top |
| yellow-corners-twist | — | regular all 5 groups | top |

Edit the JSON directly (it is the source of truth; the old generator is gitignored scratch). Omit `view` where it is "top".

- [ ] **Step 4: Add the `view` parameter to `createThumb`** — `"bottom"` uses latitude −50, longitude 30, same distance; default unchanged.

- [ ] **Step 5: Run** `npx vitest run` and `npx tsc --noEmit` — Expected: all PASS, no type errors.

- [ ] **Step 6: Commit** `feat: goal picture data for every step`.

### Task 2: Goal picture on the case grid

**Files:**
- Modify: `src/screens/cases.ts`, `src/styles.css`

**Interfaces:**
- Consumes: `Step.goalShow`, `createThumb(setup, focus, view)` (Task 1).

- [ ] **Step 1: Above the tiles, render** `el("div", { class: "goal" }, el("span", { class: "goal-label" }, "🎯 Xong bước này:"), createThumb(goalShow.setup ?? "", goalShow.focus, goalShow.view))`. Style it smaller than a tile, with a soft frame so it does not look like a choosable case (not a button).
- [ ] **Step 2: Verify in the browser pane** (`npm run build`, preview on 4173): open Bông hoa, Dấu cộng trắng, Góc vàng về chỗ; the goal cube renders (non-zero canvas height), white steps show the white face from below, Góc vàng về chỗ shows twisted corners.
- [ ] **Step 3: Commit** `feat: show the goal picture on each step's case grid`.

### Task 3: Intro route, layers entry, first-run jump

**Files:**
- Modify: `src/router.ts`, `src/main.ts`, `src/screens/layers.ts`, `src/screens/children.ts`, `src/screens/edit-person.ts`, `src/voice/phrases.ts`, `src/styles.css`
- Test: `tests/router.test.ts`, `tests/intro.test.ts` (new)

**Interfaces:**
- Produces: `Route` member `{ name: "intro"; childId: string; card: number }`; `INTRO_CARDS = 5` (exported from `src/router.ts`); hash `#/c/<child>/intro/<n>`; `shouldHighlightIntro(store: Store, childId: string): boolean` in `src/screens/layers.ts`; `layerRoute(layer: Layer, childId: string): Route` in `src/screens/layers.ts` (cases route when the layer has one step, else steps); phrase `pickAvatar(child)`.

- [ ] **Step 1: Write the failing tests.** In `tests/router.test.ts`: round-trip `{ name: "intro", childId: "a1", card: 3 }` ↔ `"#/c/a1/intro/3"`; `resolveRoute` maps cards `0`, `6`, and `parseHash("#/c/a1/intro/abc")` to card 1 for an existing child, and a missing child to `{ name: "children" }`. In `tests/intro.test.ts`: `shouldHighlightIntro` is true for a new person and false after `toggleLearned(id, someCaseKey)`.
- [ ] **Step 2: Run** `npx vitest run tests/router.test.ts tests/intro.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** the route (parse `abc` as `NaN` → resolve to 1), `shouldHighlightIntro` (no learned case in the whole lesson), `layerRoute`; add the first card on the layers screen — `👋 Làm quen` / `Cho người mới`, no stars, class `pulse` when `shouldHighlightIntro`; `main.ts` renders `renderIntro` (stub in this task: header + "Thẻ n" so the route is reachable; Task 5 fills it).
- [ ] **Step 4: First-run jump** — in `children.ts` "Thêm người", the `onDone` passed to `openEditPerson` navigates to `{ name: "intro", childId: child.id, card: 1 }`; editing an existing person keeps today's behaviour. `openEditPerson` speaks `pickAvatar(child)` when it opens. Add `pickAvatar = (child) => youSay("Chọn một hình cho {you} nhé.", child)` to phrases and to `allPhrases` for both people.
- [ ] **Step 5: Run** `npm run voice`, then `npx vitest run` and `npx tsc --noEmit` — Expected: all PASS (voice test sees the new clips).
- [ ] **Step 6: Commit** `feat: intro route, "Làm quen" entry and first-run jump`.

### Task 4: Intro cube driver

**Files:**
- Create: `src/cube/intro-player.ts`
- Test: `tests/intro-player.test.ts`

**Interfaces:**
- Produces:
  - `createIntroDriver(view: { show(cmd: { setup: string; animate: string | null }): void }): IntroDriver`
  - `IntroDriver = { turn(m: Move): void; play(alg: string): Promise<void>; reset(): void; done(): string; destroy(): void }`
  - `mountIntroPlayer(host: HTMLElement, focus: Focus): IntroDriver & { setFocus(f: Focus): void; resetView(): void }` — a TwistyPlayer like `mountCasePlayer` (ORIENT prefix, VIEW camera, no mirror).
- Semantics: commands are absolute (`setup` = every move already done, `animate` = the one move to animate). `turn` animates `m` from the current state and appends it. `play(alg)` animates each move of `alg` in turn (timing from `moveMs` + 250 ms gap, like the controller) and appends them; it resolves when done or cancelled. `reset` cancels and shows the solved cube. `destroy` cancels pending timers.

- [ ] **Step 1: Write the failing tests** (fake view recording commands, `vi.useFakeTimers()`, `advanceTimersByTimeAsync`):
  - `turn(R)` then `turn(U)` → last command `{ setup: "R", animate: "U" }`, `done() === "R U"`.
  - Five fast `turn`s without waiting → `done()` lists all five in order.
  - `play("R U")` → shows `{setup:"", animate:"R"}` then, after 1250 ms, `{setup:"R", animate:"U"}`; promise resolves; `done() === "R U"`.
  - `reset()` during `play` → no further commands after the reset command `{ setup: "", animate: null }`, `done() === ""`.
  - `destroy()` during `play` → no commands after it.
- [ ] **Step 2: Run** `npx vitest run tests/intro-player.test.ts` — Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `createIntroDriver` with a run token (each `turn`/`play`/`reset`/`destroy` bumps it) and `mountIntroPlayer` (show = set `experimentalSetupAlg` to `${ORIENT} ${setup}`, `alg` to animate, `jumpToStart`, `play`; `setFocus` assigns `buildMask`).
- [ ] **Step 4: Run** `npx vitest run` — Expected: PASS.
- [ ] **Step 5: Commit** `feat: intro cube driver`.

### Task 5: The five intro cards

**Files:**
- Modify: `src/screens/intro.ts` (replace the stub), `src/voice/phrases.ts`, `src/data/lesson.ts`, `src/styles.css`
- Test: `tests/intro.test.ts`, `tests/voice.test.ts` (unchanged; must stay green)

**Interfaces:**
- Consumes: Task 1 `goalShow`/`createThumb`, Task 3 route + `layerRoute`, Task 4 `mountIntroPlayer`.
- Produces: `facesInLesson(): Face[]` in `src/data/lesson.ts` (faces used by any case `alg`, in the order R L U D F B); phrases `introSay(card: number, child)` for cards 1–5 and `PIECE_SAY: Record<"center" | "edge" | "corner", string>`.

- [ ] **Step 1: Write the failing tests** in `tests/intro.test.ts`: `facesInLesson()` equals `["R", "L", "U", "D", "F"]`; `allPhrases()` contains `introSay(n, kid)` for n = 1..5 and all three `PIECE_SAY` values.
- [ ] **Step 2: Run** `npx vitest run tests/intro.test.ts` — Expected: FAIL.
- [ ] **Step 3: Add the phrases** (copy from spec §4; short; `{you}` where the sentence addresses the learner):
  - 1 `"Chạm vào tâm, cạnh, góc để xem từng loại mảnh."` · center `"Tâm ở giữa mỗi mặt, chỉ có một màu."` · edge `"Cạnh có hai màu."` · corner `"Góc có ba màu."`
  - 2 `"Xoay mấy thì tâm vẫn ở yên. Màu tâm là màu của mặt đó."`
  - 3 `"Cầm khối cho tâm trắng ở dưới, tâm vàng ở trên. Mặt nhìn vào {you} là mặt trước."`
  - 4 `"{You} chạm vào nút để thử xoay từng mặt."`
  - 5 `"Mình giải từng tầng, từ dưới lên. Bắt đầu với tầng một nhé."`
  Add them to `allPhrases` (both people), implement `facesInLesson`.
- [ ] **Step 4: Build `renderIntro(root, deps, childId, card): Cleanup`** with the case-page layout (cube left, side panel right), header title `Làm quen`, `rightSide(deps, childId)`, back → layers; bottom row `‹ Lùi` / 5 dots / `Tiếp ›` (card 5: `Bắt đầu Tầng 1 ›` → `layerRoute(layer-1)`); 🔊 replays `introSay`; speaks `introSay(card)` on open. Card contents per spec §4:
  1. big cube, chips Tâm / Cạnh / Góc (Tâm pre-selected) → `setFocus` to centres only / + all edges / + all corners and speak `PIECE_SAY`; title `Tâm · Cạnh · Góc`.
  2. full-colour cube, auto `play("R U F' L D'")` on open, `▶ Xem lại` = reset + play; title `Tâm không bao giờ đổi chỗ`.
  3. two thumbs of the solved cube, full colour, views bottom and top, captions `Trắng ở dưới` / `Vàng ở trên`; title `Trắng ở dưới, vàng ở trên`.
  4. full-colour cube; one row per `facesInLesson()` face with two buttons `moveArrow + text` (cw, ccw) → `turn(m)`, speak `moveSay(m, false)`, show the notation big; `↺ Về như cũ` → `reset`; title `Thử xoay nhé`.
  5. three `createThumb` pictures from the last step of each layer's `goalShow`, captions `Tầng 1/2/3`, each a button → `layerRoute`; title `Ba tầng là xong`.
  Cards 1, 2, 4 also get the `🎯 Về góc chuẩn` button (→ `resetView`). Cleanup destroys the intro player.
- [ ] **Step 5: Run** `npm run voice`, `npx vitest run`, `npm run build` — Expected: all PASS, build OK.
- [ ] **Step 6: Verify in the browser pane** (preview 4173): from layers open Làm quen, walk cards 1→5, tap each chip, replay card 2, tap several turn buttons fast then reset, tap a Tầng picture; network shows only `voice/*.mp3` that exist; console has no errors or "No recorded clip" warnings. Add a person → lands on card 1.
- [ ] **Step 7: Commit** `feat: the five "Làm quen" cards`.

### Task 6: Final review and deploy

- [ ] Whole-branch review by a fresh reviewer; fix Critical/Important with a failing test first.
- [ ] `npx vitest run`, `npm run build`, push `main`, confirm the Pages run succeeds and a new clip URL returns 200.

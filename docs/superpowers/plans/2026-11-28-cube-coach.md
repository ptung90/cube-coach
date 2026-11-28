# Cube Coach Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App web (iPad Safari) để bố dạy hai bé giải Rubik 3×3 theo phương pháp tầng: chọn bé → tầng → bước → lưới case → xem công thức 3D từng nước xoay, chỉ tô màu cần chú ý, có giọng đọc tiếng Việt.

**Architecture:** Vite + TypeScript thuần (không framework UI), router theo hash, mỗi màn hình là một hàm render DOM. Lõi khối (`src/cube/`) bọc `cubing` (kpuzzle để kiểm chứng trong Node, `<twisty-player>` để hiển thị). Toàn bộ nội dung bài học nằm trong một file JSON, được kiểm chứng tự động bằng vitest.

**Tech Stack:** Vite, TypeScript, `cubing@0.66.1` (khoá cứng), vitest, Web Speech API, localStorage.

**Spec:** `docs/superpowers/specs/2026-11-28-cube-coach-design.md`

## Global Constraints

- Thiết bị đích: iPad Safari; dev trên Windows. Node ≥ 22.3 (yêu cầu của `cubing`).
- `cubing` khoá đúng `0.66.1` (không `^`).
- Quy ước cầm khối: **trắng dưới, vàng trên**. Trong code là hằng `ORIENT = "z2"` được thêm vào đầu mọi setup (thư viện mặc định trắng trên, vàng dưới).
- Từ ngữ hiển thị: "Tầng" (3) › "Bước" › "Case"; mỗi lần xoay là "nước xoay". Tầng 1 = "Mặt trắng + hàng 1", Tầng 2 = "Hàng 2", Tầng 3 = "Hàng 3 + mặt vàng".
- Tên Việt nước xoay đúng bảng 5.5 của spec (`R` "Phải lên", `R'` "Phải xuống", `L` "Trái xuống", `L'` "Trái lên", `U` "Trên qua trái", `U'` "Trên qua phải", `D` "Dưới qua phải", `D'` "Dưới qua trái", `F` "Trước xoay xuôi kim đồng hồ", `F'` "Trước xoay ngược kim đồng hồ"; `X2` = tên của `X` + ", hai lần").
- Câu màu hai bên, nguyên văn: "Màu có thể khác — con xem mảnh này trùng màu tâm nào."
- Câu trấn an Tầng 3 bước 4, nguyên văn: "Hàng dưới bị lộn xộn là bình thường, làm hết các góc sẽ tự về."
- Không backend, không camera, không solver, không PWA ở v1.
- Commit theo dạng `type: description` (ví dụ `feat: add move labels`).

## Review Focus

1. Safari chặn giọng đọc trước cú chạm đầu tiên → app không lỗi, im lặng cho tới khi bé chạm (test ở Task 5).
2. `localStorage` không dùng được (chế độ riêng tư, bị chặn) → app vẫn chạy, chỉ không lưu ⭐ (test ở Task 4).
3. Hash trỏ tới bé/tầng/bước/case không còn tồn tại (bookmark cũ, đã xoá bé) → quay về màn chọn bé, không trắng màn (test ở Task 6).
4. Bé bấm tới/lui liên tục khi animation đang chạy → chỉ số nước xoay và trạng thái khối vẫn khớp nhau (test ở Task 7).
5. Thiết bị không có giọng vi-VN → ẩn 🔊, thêm class chữ to (test ở Task 5).

---

## File Structure

```
cube-coach/
  index.html
  package.json, tsconfig.json, vite.config.ts
  spike.html, src/spike.ts          # Task 1, xoá ở Task 9
  docs/spike-notes.md               # kết quả spike
  src/
    main.ts                         # khởi động, gắn router
    styles.css
    cube/
      orient.ts                     # ORIENT
      pieces.ts                     # tên mảnh theo màu ↔ chỉ số orbit
      moves.ts                      # parse/invert/nhãn Việt
      pattern.ts                    # áp alg, các vị từ kiểm tra
      mask.ts                       # focus → StickeringMask
      player.ts                     # bọc <twisty-player>, đi từng nước
    data/
      types.ts                      # kiểu dữ liệu bài học
      beginner-3x3.json             # nội dung
      lesson.ts                     # load + tra cứu
    store.ts                        # hồ sơ bé + ⭐
    speech.ts                       # giọng đọc
    router.ts                       # parse/format hash
    screens/
      children.ts, layers.ts, steps.ts, cases.ts, case.ts
  tests/
    pieces.test.ts, moves.test.ts, pattern.test.ts, mask.test.ts,
    store.test.ts, speech.test.ts, router.test.ts, player.test.ts,
    lesson-data.test.ts
```

---

### Task 1: Dựng dự án + spike hướng màu/mask

Mục tiêu: có dự án chạy được và **trả lời các câu hỏi rủi ro của spec mục 6** trước khi viết lõi.

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.ts`, `spike.html`, `src/spike.ts`, `docs/spike-notes.md`, `tests/smoke.test.ts`, `.gitignore`

**Interfaces:**
- Produces: `npm run dev` (Vite, `--host` để mở từ iPad qua LAN), `npm test` (vitest run), `npm run build`. `docs/spike-notes.md` với các câu trả lời bên dưới — Task 2, 3, 7 dựa vào đó.

- [ ] **Step 1:** `git init`, `npm create vite@latest . -- --template vanilla-ts`, `npm i cubing@0.66.1 --save-exact`, `npm i -D vitest`. Kiểm `node -v` ≥ 22.3. `vite.config.ts`: `base: "./"`, `server.host: true`, multi-page input gồm `index.html` và `spike.html`.
- [ ] **Step 2: Smoke test kpuzzle trong Node** — `tests/smoke.test.ts`:

```ts
import { cube3x3x3 } from "cubing/puzzles";
test("3x3 kpuzzle orbits", async () => {
  const kp = await cube3x3x3.kpuzzle();
  const p = kp.defaultPattern();
  expect(Object.keys(p.patternData).sort()).toEqual(["CENTERS", "CORNERS", "EDGES"]);
  expect(p.patternData.EDGES.pieces.length).toBe(12);
  expect(p.patternData.CORNERS.pieces.length).toBe(8);
});
```
Run: `npm test` → PASS (nếu tên orbit khác, ghi tên thật vào spike-notes và sửa test cho đúng).

- [ ] **Step 3: Trang spike** `spike.html` + `src/spike.ts`: vài `<twisty-player>` cạnh nhau để quan sát bằng mắt và ghi vào `docs/spike-notes.md`:
  1. Màu mặc định U/F/R/D/L/B (dự kiến trắng/xanh lá/đỏ/vàng/cam/xanh dương).
  2. Thứ tự mảnh trong orbit (dự kiến EDGES: UF UR UB UL DF DR DB DL FR FL BR BL; CORNERS: UFR URB UBL ULF DRF DFL DLB DBR; CENTERS: U L F R B D) — kiểm bằng cách gán mask chỉ `regular` cho đúng một chỉ số rồi xem mảnh nào sáng.
  3. Gán `player.experimentalStickeringMaskOrbits = <object>` (gán **object qua property JS**, không qua attribute) có chạy không; mask đi theo **danh tính mảnh** hay theo **vị trí** khi thêm `z2` vào `experimentalSetupAlg`.
  4. `oriented` hiển thị thế nào (dự kiến: chỉ tô sticker U/D của mảnh).
  5. Sau `z2` trong setup, `alg = "R"` có xoay mặt đang ở bên phải không (ký hiệu tương đối theo hướng mới).
  6. `jumpToStart()` + `play()` có chạy một alg 1 nước rồi dừng; `tempoScale` nào cho ≈ 1 giây/nước.
  7. Kéo xoay góc nhìn trên iPad có lẫn với cuộn trang không; `cameraLatitude`/`cameraLongitude`/`cameraLatitudeLimit` gán lại có đưa góc nhìn về chuẩn không; giá trị góc chuẩn đẹp (ghi số).
  8. Hiệu năng ~5 player nhỏ cùng lúc trên iPad; `experimentalScreenshot()` (nếu có) trả gì.
  9. `speechSynthesis.getVoices()` trên iPad có giọng `vi-VN` không.
- [ ] **Step 4:** Nếu mục 3 cho thấy mask **đi theo vị trí** (không theo mảnh) hoặc mục 5 sai: dừng lại, ghi rõ trong spike-notes và báo bố trước khi sang Task 2 (thiết kế mask/ORIENT sẽ phải đổi).
- [ ] **Step 5: Commit** `chore: scaffold vite project and cubing spike`

---

### Task 2: Lõi khối — mảnh, nước xoay, vị từ kiểm tra

**Files:**
- Create: `src/cube/orient.ts`, `src/cube/pieces.ts`, `src/cube/moves.ts`, `src/cube/pattern.ts`
- Test: `tests/pieces.test.ts`, `tests/moves.test.ts`, `tests/pattern.test.ts`

**Interfaces:**
- Consumes: thứ tự orbit và màu mặc định đã xác nhận trong `docs/spike-notes.md`.
- Produces:
  - `export const ORIENT = "z2";`
  - `type Orbit = "EDGES" | "CORNERS" | "CENTERS"; type PieceRef = { orbit: Orbit; index: number };`
  - `type PieceSelector = "white-edges" | "white-corners" | "middle-edges" | "yellow-edges" | "yellow-corners" | "centers" | string;` — chuỗi khác là một mảnh theo chữ cái màu viết hoa, nối bằng `-`, thứ tự bất kỳ: `"W-G"`, `"G-W"`, `"W-G-R"`. Màu: `W` trắng, `Y` vàng, `G` xanh lá, `B` xanh dương, `R` đỏ, `O` cam.
  - `resolvePieces(sel: PieceSelector[]): PieceRef[]` (khử trùng; ném lỗi nếu chuỗi không hợp lệ).
  - `type Move = { face: "R"|"L"|"U"|"D"|"F"|"B"; amount: 1 | -1 | 2; text: string }`
  - `parseAlg(alg: string): Move[]` (chỉ nhận mặt R L U D F B với hậu tố `'`/`2`; ném lỗi với ký hiệu khác), `invertAlg(alg: string): string`, `expandRepeat(unit: string, times: number): string`, `moveLabelVi(m: Move): string`, `moveArrow(m: Move): string`.
  - `type Goal = { kind: "solved" | "permuted"; pieces: PieceSelector[]; allowAUF?: boolean } | { kind: "topOriented"; pieces: PieceSelector[] }`
  - `applyFromStart(alg: string): Promise<KPattern>` — áp `ORIENT + " " + alg` lên khối giải.
  - `meets(p: KPattern, goal: Goal): Promise<boolean>`

- [ ] **Step 1: Test mảnh** — `resolvePieces(["white-edges"])` trả 4 mảnh, tất cả thuộc `EDGES`; `resolvePieces(["W-G"])` bằng `resolvePieces(["G-W"])`, dài 1; `"middle-edges"` là 4 cạnh không chứa W/Y; `"W-Y"` ném lỗi; `resolvePieces(["white-edges","W-G"])` vẫn dài 4.
- [ ] **Step 2: Test nước xoay**:
  - `parseAlg("R U' F2")` → `[{face:"R",amount:1,text:"R"},{face:"U",amount:-1,text:"U'"},{face:"F",amount:2,text:"F2"}]`
  - `invertAlg("R U R' U'")` → `"U R U' R'"`; `invertAlg("F2")` → `"F2"`
  - `expandRepeat("R U R' U'", 2)` → `"R U R' U' R U R' U'"`
  - `moveLabelVi` đúng cả 10 tên trong Global Constraints; `moveLabelVi(parseAlg("U2")[0])` → `"Trên qua trái, hai lần"`
  - `moveArrow`: R ⬆, R' ⬇, L ⬇, L' ⬆, U ⬅, U' ➡, D ➡, D' ⬅, F ↻, F' ↺, hai lần thêm `×2`.
  - `parseAlg("x2")` ném lỗi.
- [ ] **Step 3: Test vị từ** — `tests/pattern.test.ts`:
  - `meets(await applyFromStart(""), {kind:"solved", pieces:["white-edges","white-corners","middle-edges","yellow-edges","yellow-corners"]})` → true.
  - Sau `"R"`: `solved` của `["yellow-edges"]` → false; `solved` của `["middle-edges"]` → false; sau `"U"`: `solved` của `["white-edges","white-corners","middle-edges"]` → true, `solved` của `["yellow-edges"]` → false nhưng với `allowAUF: true` → true.
  - Sau `invertAlg("F R U R' U' F'")`: `topOriented` của `["yellow-edges"]` → false; sau cả `invertAlg(...)` rồi alg → true.
  - Sau `"R U R' U'"` ×6 (về giải) → `solved` tất cả → true.
- [ ] **Step 4:** Chạy test → FAIL. Viết `pieces.ts` (bảng màu mặc định từ spike-notes: tên vị trí → màu, ví dụ `UF` = W+G), `moves.ts`, `pattern.ts`. Định nghĩa vị từ trên **pattern tham chiếu** `R0 = applyFromStart("")`:
  - `solved`: mỗi mảnh nằm đúng vị trí và đúng orientation như trong `R0`; với `allowAUF`, thử thêm `""`, `"U"`, `"U2"`, `"U'"` lên pattern trước khi so.
  - `permuted`: chỉ so vị trí (bỏ orientation), cũng hỗ trợ `allowAUF`.
  - `topOriented`: mỗi mảnh nằm trong các vị trí của hàng trên (vị trí mà mảnh vàng chiếm trong `R0`) và orientation = 0 (sticker trắng/vàng của mảnh hướng lên). Dùng cho cả cạnh vàng (dấu cộng vàng) lẫn cạnh trắng (bông hoa).
  - Thêm test: sau `"F2 R2 B2 L2"` (đưa dấu cộng trắng lên thành bông hoa, tính theo hướng sau `ORIENT`) → `topOriented` của `["white-edges"]` → true.
- [ ] **Step 5:** `npm test` → PASS. **Commit** `feat: cube core (pieces, moves, goal predicates)`

---

### Task 3: Mask tô màu

**Files:**
- Create: `src/cube/mask.ts`
- Test: `tests/mask.test.ts`

**Interfaces:**
- Consumes: `resolvePieces`, `PieceSelector` (Task 2); kết luận spike về `oriented` và danh tính mảnh.
- Produces:
  - `type Focus = { regular: PieceSelector[]; oriented?: PieceSelector[]; dim?: PieceSelector[] }`
  - `buildMask(f: Focus): StickeringMask` — `StickeringMask` theo kiểu của `cubing` (`{ orbits: { [orbit]: { pieces: { facelets: ("regular"|"dim"|"oriented"|"ignored")[] }[] } } }`). Mảnh trong `regular` → mọi facelet `regular`; `oriented` → `oriented`; `dim` → `dim`; còn lại → `ignored`. Tâm (`CENTERS`) luôn `regular` (bé cần tâm để so màu). Nếu một mảnh có trong nhiều nhóm, ưu tiên `regular` > `oriented` > `dim`.

- [ ] **Step 1: Test** — `buildMask({regular:["yellow-edges"]})`: đúng 4 cạnh có mọi facelet `regular`, 8 cạnh còn lại `ignored`, mọi góc `ignored`, mọi tâm `regular`; số facelet mỗi cạnh = 2, mỗi góc = 3. `buildMask({regular:["W-G"], dim:["white-edges"]})`: `W-G` là `regular`, 3 cạnh trắng khác `dim`.
- [ ] **Step 2:** Chạy → FAIL. Viết `mask.ts`. Chạy → PASS.
- [ ] **Step 3:** Thêm vào `spike.html` một player dùng `buildMask({regular:["yellow-edges"]})` với setup `ORIENT` và xác nhận bằng mắt chỉ 4 cạnh vàng trên đỉnh sáng màu.
- [ ] **Step 4: Commit** `feat: build stickering masks from focus`

---

### Task 4: Hồ sơ bé và ⭐

**Files:**
- Create: `src/store.ts`
- Test: `tests/store.test.ts`

**Interfaces:**
- Produces:
  - `type Child = { id: string; name: string; avatar: string }` (avatar là emoji).
  - `createStore(storage: Storage | null): Store` với `Store = { listChildren(): Child[]; addChild(name: string, avatar: string): Child; removeChild(id: string): void; isLearned(childId: string, caseKey: string): boolean; toggleLearned(childId: string, caseKey: string): boolean; countLearned(childId: string, caseKeys: string[]): number }`.
  - `caseKey` = `"<layerId>/<stepId>/<caseId>"`.
  - `defaultStore()` dùng `window.localStorage` bọc try/catch; truy cập lỗi → `createStore(null)` (chỉ giữ trong bộ nhớ).
  - Khoá lưu: `cube-coach:v1`.

- [ ] **Step 1: Test** với một `Storage` giả bằng Map: thêm 2 bé → `listChildren()` dài 2 theo thứ tự thêm; `toggleLearned` trả `true` rồi `false`; `countLearned` đếm đúng; tạo store mới trên cùng storage thấy lại dữ liệu; `removeChild` xoá cả ⭐ của bé đó.
- [ ] **Step 2: Test Review Focus #2:** `createStore(null)` vẫn thêm bé/đánh ⭐ trong phiên; một `Storage` có `setItem` ném lỗi → không ném ra ngoài, dữ liệu vẫn có trong bộ nhớ; JSON hỏng trong storage → bắt đầu rỗng.
- [ ] **Step 3:** FAIL → viết `store.ts` → PASS. **Commit** `feat: child profiles and learned stars`

---

### Task 5: Giọng đọc

**Files:**
- Create: `src/speech.ts`
- Test: `tests/speech.test.ts`

**Interfaces:**
- Produces: `createSpeech(synth: SpeechSynthesis | undefined): Speech` với `Speech = { available(): Promise<boolean>; unlock(): void; speak(text: string): void; cancel(): void }`. `defaultSpeech()` dùng `window.speechSynthesis`.
  - `available()` true khi có voice `lang` bắt đầu bằng `vi` (chờ sự kiện `voiceschanged` tối đa 1500 ms).
  - `unlock()` gọi trong handler cú chạm đầu tiên: phát một utterance rỗng `""` để Safari mở khoá.
  - `speak()` trước `unlock()` hoặc khi không có giọng Việt → không làm gì, không ném lỗi. Mỗi lần `speak` gọi `cancel()` trước (không xếp hàng chồng giọng). `lang = "vi-VN"`, `rate = 0.9`, chọn voice vi đầu tiên.

- [ ] **Step 1: Test** với `SpeechSynthesis` giả: không có voice vi → `available()` false, `speak("a")` không gọi `synth.speak`; có voice `vi-VN` + đã `unlock()` → `speak("Phải lên")` gọi `synth.cancel` rồi `synth.speak` với utterance `lang === "vi-VN"`; `speak` trước `unlock` → không gọi `synth.speak` (Review Focus #1); `createSpeech(undefined)` → `available()` false, mọi hàm không ném lỗi.
- [ ] **Step 2:** Test chạy trong môi trường `jsdom` (cấu hình `environment: "jsdom"` cho file này, `npm i -D jsdom`); tự định nghĩa `SpeechSynthesisUtterance` giả nếu jsdom không có.
- [ ] **Step 3:** FAIL → viết → PASS. **Commit** `feat: vietnamese speech wrapper`

---

### Task 6: Dữ liệu, router và các màn hình duyệt

**Files:**
- Create: `src/data/types.ts`, `src/data/lesson.ts`, `src/data/beginner-3x3.json` (khung + Tầng 3 bước 1 đầy đủ để có dữ liệu thật), `src/router.ts`, `src/screens/children.ts`, `src/screens/layers.ts`, `src/screens/steps.ts`, `src/screens/cases.ts`, `src/styles.css`, `src/main.ts`
- Test: `tests/router.test.ts`

**Interfaces:**
- Consumes: `Store` (Task 4), `Speech` (Task 5), `buildMask`, `Focus` (Task 3), `Goal` (Task 2).
- Produces:
  - `types.ts`:
    ```ts
    type Lesson = { method: string; layers: Layer[] };
    type Layer = { id: string; order: number; title: string; subtitle: string; say: string; steps: Step[] };
    type Step = { id: string; order: number; title: string; say: string; sideColors: boolean;
                  focus: Focus; keep: PieceSelector[]; goal: Goal; cases: Case[] };
    type Case = { id: string; name: string; hold: string; setup?: string; alg: string;
                  repeat?: { unit: string; times: number; sayName: string };
                  next?: string; goal?: Goal; keep?: PieceSelector[]; note?: string };
    ```
    `keep` = các mảnh của bước trước phải còn nguyên (dùng `kind: "solved"`); `case.goal`/`case.keep` ghi đè của bước khi có. `sideColors: true` → hiện câu màu hai bên. `note` = câu đọc thêm (dùng cho câu trấn an Tầng 3 bước 4).
  - `lesson.ts`: `getLesson(): Lesson`, `findLayer(id)`, `findStep(layerId, stepId)`, `findCase(layerId, stepId, caseId)` (trả `undefined` khi không có), `caseSetup(c: Case): string` (= `c.setup ?? invertAlg(c.alg)`), `caseKeysOfStep(layer, step): string[]`, `caseKeysOfLayer(layer): string[]`.
  - `router.ts`: `type Route = { name: "children" } | { name: "layers"; childId } | { name: "steps"; childId; layerId } | { name: "cases"; childId; layerId; stepId } | { name: "case"; childId; layerId; stepId; caseId }`; `parseHash(hash: string): Route`; `toHash(r: Route): string`. Dạng hash: `#/`, `#/c/<child>`, `#/c/<child>/l/<layer>`, `.../s/<step>`, `.../s/<step>/k/<case>`. Hash không khớp → `{name:"children"}`.
  - Màn hình: `renderChildren(root, deps)`, `renderLayers(root, deps, route)`, `renderSteps(...)`, `renderCases(...)` với `deps = { store, speech, navigate(r: Route) }`.
- [ ] **Step 1: Test router**: `toHash` ↔ `parseHash` khứ hồi cho cả 5 loại; `parseHash("#/xyz")` → children; `parseHash("")` → children.
- [ ] **Step 2: Test Review Focus #3** (trong `router.test.ts`, gọi hàm thuần `resolveRoute(route, store, lesson): Route` cũng nằm trong `router.ts`): bé không tồn tại → `{name:"children"}`; tầng/bước/case không tồn tại → lùi về cấp cha gần nhất còn hợp lệ.
- [ ] **Step 3:** FAIL → viết `router.ts`, `types.ts`, `lesson.ts`, JSON khung (3 tầng với `title`/`subtitle`/`say` đúng Global Constraints; Tầng 3 bước 1 "Dấu cộng vàng" với 3 case `dot`/`L`/`line`, `focus: {regular: ["yellow-edges"]}` hoặc `oriented` theo kết luận spike, `goal: {kind:"topOriented", pieces:["yellow-edges"]}`, `keep: ["white-edges","white-corners","middle-edges"]`, alg `F R U R' U' F'`; `dot.next = "L"`, `L.next = "line"`). PASS.
- [ ] **Step 4:** Viết các màn hình duyệt theo spec 5.2: chọn bé (nút to emoji + tên, nút "+" thêm bé bằng `prompt`, cú chạm đầu tiên gọi `speech.unlock()`); 3 tầng (thẻ to + `⭐ đã thuộc/tổng`); các bước (thẻ "1, 2, 3…" + ⭐; **tầng chỉ có một bước thì `navigate` thẳng tới lưới case**); lưới case (mỗi ô một player nhỏ tĩnh: `experimentalSetupAlg = ORIENT + " " + caseSetup(c)`, `alg = ""`, mask từ `step.focus`, `controlPanel = "none"`, không kéo; tên case dưới ô; nếu `step.sideColors` hiện câu màu hai bên). Mở màn tầng/bước/lưới thì `speech.speak(say)`. Nút quay lại ở mọi màn. Nếu spike mục 8 cho thấy 5 player chậm trên iPad: dùng `experimentalScreenshot()` một lần rồi hiện `<img>`.
- [ ] **Step 5:** `npm run dev`, mở trình duyệt: thêm bé → Tầng 3 → Dấu cộng vàng → thấy 3 ô với chỉ cạnh vàng tô màu, đúng hình chấm / chữ L / gạch. Chụp màn hình.
- [ ] **Step 6: Commit** `feat: lesson data model, router and browse screens`

---

### Task 7: Trang case và player đi từng nước

**Files:**
- Create: `src/cube/player.ts`, `src/screens/case.ts`
- Test: `tests/player.test.ts`

**Interfaces:**
- Consumes: `parseAlg`, `moveLabelVi`, `moveArrow`, `ORIENT` (Task 2), `buildMask` (Task 3), `Store`, `Speech`, `lesson.ts`, `Route` (Task 6); góc chuẩn và `tempoScale` từ spike-notes.
- Produces:
  - `createStepper(moves: Move[]): Stepper` — **logic thuần, không DOM**: `{ index(): number; canNext(): boolean; canPrev(): boolean; next(): StepCmd | null; prev(): StepCmd | null; reset(): StepCmd }` với `StepCmd = { setupMoves: string; animate: string | null }`. `index` = số nước đã làm (0…n).
    - `next()` từ index i (i < n) → `{ setupMoves: moves[0..i-1], animate: moves[i] }`, index = i+1 (animate nước i).
    - `prev()` từ index i (i > 0) → `{ setupMoves: moves[0..i-2], animate: null }`, index = i-1 (hiện tĩnh trạng thái sau i-1 nước, không animate).
    - `reset()` → `{ setupMoves: "", animate: null }`, index = 0.
    - Bất biến: `setupMoves` + `animate` (nếu có) luôn = đúng `index()` nước đầu tiên.
  - `mountCasePlayer(el: HTMLElement, opts: { setup: string; alg: string; focus: Focus; size: "large" }): CasePlayer` với `{ next(): void; prev(): void; reset(): void; playAll(): Promise<void>; resetView(): void; onIndex(cb: (i: number) => void): void; destroy(): void }`. Mỗi lệnh: `player.experimentalSetupAlg = ORIENT + " " + setup + " " + setupMoves`, `player.alg = animate ?? ""`, rồi `jumpToStart(); play()` (hoặc `jumpToEnd()`). Mọi lệnh gọi `resetView()` trước (spec 5.2). `playAll` = gọi `next()` lần lượt, chờ ≈ thời lượng một nước (từ spike) giữa các lần; dừng nếu người dùng bấm nút khác.
- [ ] **Step 1: Test stepper**: với `parseAlg("R U R' U'")`: ban đầu `index()=0`, `canPrev()=false`; `next()` ×4 → `index()=4`, `canNext()=false`, `next()` lần 5 trả `null`; `prev()` → `index()=3`; `reset()` → 0. **Review Focus #4:** gọi xen kẽ 20 lần `next/prev` ngẫu nhiên (seed cố định) → `index()` luôn trong [0,4] và lệnh cuối mô tả đúng trạng thái sau `index()` nước (so bằng `applyFromStart` + `meets({kind:"solved", ...})` giữa "setup + các nước đã làm" và chuỗi tính từ lệnh).
- [ ] **Step 2:** FAIL → viết `createStepper` → PASS.
- [ ] **Step 3:** Viết `mountCasePlayer` và màn `case.ts` theo spec 5.2: player lớn (kéo xoay được, `cameraLatitudeLimit` từ spike); nút "Về góc chuẩn"; câu `hold` + 🔊; nếu `step.sideColors` thì câu màu hai bên; nước hiện tại = `moveArrow` to + `moveLabelVi` + ký hiệu; dải tất cả nước xoay, tô nước hiện tại; nút ⏮ lùi, ⏭ tới, ▶ phát hết, ↺ làm lại; mỗi lần sang nước thì `speech.speak(moveLabelVi(m))`; nếu `case.repeat` thì trước khi phát đọc `"<sayName>, <times> lần"` và dải nước xoay chia nhóm theo `unit`; nếu `case.note` thì đọc khi mở trang; nút "Con thuộc rồi ⭐" gọi `store.toggleLearned`. Khi `case.next` có: sau nước cuối hiện nút "Tiếp: <tên case next>".
- [ ] **Step 4:** Mở trình duyệt, Tầng 3 → Dấu cộng vàng → Chữ L: bấm ⏭ từng nước tới hết, thấy khối thành hình gạch; ⏮ quay lui đúng; bấm nhanh liên tục không lệch; kéo xoay rồi bấm ⏭ → góc nhìn về chuẩn. Chụp màn hình.
- [ ] **Step 5: Commit** `feat: case page with step-by-step player`

---

### Task 8: Soạn đủ dữ liệu 3 tầng / 8 bước + kiểm chứng

**Files:**
- Modify: `src/data/beginner-3x3.json`
- Test: `tests/lesson-data.test.ts`

**Interfaces:**
- Consumes: `getLesson`, `caseSetup` (Task 6), `applyFromStart`, `meets`, `parseAlg`, `expandRepeat`, `resolvePieces` (Task 2).

- [ ] **Step 1: Viết test kiểm chứng** — với mọi tầng › bước › case:
  - `parseAlg(alg)` và `parseAlg(setup)` không lỗi; mọi `PieceSelector` trong focus/keep/goal resolve được; `id` duy nhất trong phạm vi cha; `next` (nếu có) trỏ tới case cùng bước.
  - Nếu có `repeat`: `alg === expandRepeat(repeat.unit, repeat.times)`.
  - `S = applyFromStart(caseSetup(c))`: `meets(S, {kind:"solved", pieces: keep})` (keep = `c.keep ?? step.keep`; rỗng thì bỏ qua).
  - `E = applyFromStart(caseSetup(c) + " " + c.alg)`: `keep` vẫn đúng **và** `goal` (= `c.goal ?? step.goal`) đúng — **trừ khi** có `next`: khi đó `goal` chưa đúng ở `E`, và thử `AUF ∈ {"", "U", "U2", "U'"}` + alg của case `next` (đệ quy theo chuỗi `next`, tối đa 3 lần) thì có một nhánh đạt `goal` mà vẫn giữ `keep`.
  - Bước có `sideColors` = true đúng ở: Tầng 1 bước 2–3, Tầng 2 bước 1, Tầng 3 bước 2–3.
- [ ] **Step 2:** Chạy → FAIL (chưa có dữ liệu). Soạn dữ liệu theo bảng dưới; `setup` do builder tìm (bắt đầu từ trạng thái "mọi thứ của bước trước đã xong, chỉ mảnh đích lệch"), lặp tới khi test PASS **và** hình ở lưới đúng mô tả (kiểm bằng mắt ở Step 3).

| Tầng › Bước | id bước | focus.regular | keep | goal | Case (id: mô tả — alg) |
|---|---|---|---|---|---|
| 1 › 1 Bông hoa | `daisy` | `white-edges` | — | `topOriented` `white-edges` (cả 4 cạnh trắng ở hàng trên, trắng hướng lên) | `middle`: cạnh trắng ở hàng giữa — 1 nước (vd `R'` hoặc `F`, căn bằng `U` trước nếu chỗ trên bị chiếm) · `bottom`: cạnh trắng ở hàng dưới — `F2` (sau khi xoay `U` cho chỗ trống ở trên) · `flipped`: cạnh ở hàng trên nhưng trắng quay ra ngoài — `F U' R` |
| 1 › 2 Dấu cộng trắng | `white-cross` | `white-edges` | — | `solved` `white-edges` | `aligned`: cạnh đã trùng tâm — `F2` · `one`: lệch một — `U F2` · `two`: lệch hai — `U2 F2` |
| 1 › 3 Góc trắng | `white-corners` | `white-corners` (+ `dim`: `white-edges`) | `white-edges` | `solved` `white-edges`,`white-corners` | `right`: trắng quay phải — repeat `R U R' U'` ×1 · `front`: trắng quay trước — ×5 · `up`: trắng hướng lên — ×3 · `stuck`: góc kẹt sai ở dưới — ×1 rồi làm lại như case khác (`next` theo kết quả) |
| 2 › 1 Cạnh hàng giữa | `middle-edges` | `middle-edges` (+ `dim`: trắng) | `white-edges`,`white-corners` | `solved` + `middle-edges` | `right`: `U R U' R' U' F' U F` · `left`: `U' L' U L U F U' F'` · `stuck`: cạnh kẹt sai chỗ — chạy `right` để đẩy ra, `next: "right"` hoặc `"left"` |
| 3 › 1 Dấu cộng vàng | `yellow-cross` | `yellow-edges` (oriented) | trắng + `middle-edges` | `topOriented` `yellow-edges` | `dot` (next `L`), `L` (next `line`), `line` — `F R U R' U' F'` |
| 3 › 2 Xếp cạnh vàng | `yellow-edges` | `yellow-edges` | như trên | `solved` `yellow-edges`, `allowAUF` | `adjacent`: hai cạnh đúng kề nhau — `R U R' U R U2 R'` · `opposite` (next `adjacent`) |
| 3 › 3 Góc vàng về chỗ | `yellow-corners-place` | `yellow-corners` | như trên + `yellow-edges` | `permuted` `yellow-corners` | `one`: một góc đúng ở trước–phải — `U R U' L' U R' U' L` · `none` (next `one`) |
| 3 › 4 Lật góc vàng | `yellow-corners-twist` | `yellow-corners` (oriented) | — (`keep: []` ở các case 1 góc) | case 1 góc: `goal` riêng `topOriented` cho đúng mảnh đích · case `demo`: `solved` tất cả | `right`: vàng quay phải — repeat `R' D' R D` ×2 · `front`: vàng quay trước — ×4 · `demo`: 2 góc cần lật — `(R' D' R D)×2 U (R' D' R D)×4 U'` hoặc theo setup; `note` = câu trấn an |

  Câu `hold` mô tả theo vị trí và tâm, không gọi tên màu cố định (spec 5.4), ví dụ "Cạnh trùng màu tâm trước, đi sang phải", "Đặt chữ L ở góc trái phía sau", "Góc cần lật để ở trước–phải, phía trên". Số lần lặp ở Tầng 1 bước 3 và Tầng 3 bước 4 là ứng viên — test quyết định con số đúng.
- [ ] **Step 3:** `npm test` → PASS. Mở trình duyệt duyệt hết 8 bước: mỗi ô lưới đúng hình mô tả, mỗi case chạy hết thì đạt mục tiêu. Chụp màn hình mỗi bước.
- [ ] **Step 4: Commit** `feat: full beginner 3x3 lesson data with verification`

---

### Task 9: Hoàn thiện, kiểm tra trên iPad, build

**Files:**
- Delete: `spike.html`, `src/spike.ts` (giữ `docs/spike-notes.md`)
- Modify: `vite.config.ts`, `src/styles.css`, `src/main.ts`

- [ ] **Step 1:** Review Focus #5: khi `speech.available()` false → ẩn mọi nút 🔊 và thêm class `no-voice` lên `<body>` (CSS tăng cỡ chữ câu hướng dẫn). Thêm test trong `tests/speech.test.ts` cho hàm `applyVoiceUi(body, available)` nếu tách ra; hoặc kiểm bằng tay với `speechSynthesis` bị ghi đè trong DevTools.
- [ ] **Step 2:** `npm test` → PASS toàn bộ; `npm run build` → không lỗi TypeScript; `npx vite preview --host` mở được.
- [ ] **Step 3: Kiểm trên iPad của bé** (bố cầm máy, cùng Wi-Fi, mở `http://<IP máy>:4173`): giọng Việt đọc sau cú chạm đầu; kéo xoay mượt, không cuộn trang; lưới case không giật; chữ và nút đủ to. Ghi kết quả vào `docs/spike-notes.md` mục "Kiểm tra iPad".
- [ ] **Step 4: Commit** `chore: polish, remove spike, verify on ipad`
- [ ] **Step 5 (chỉ khi bố đồng ý):** tạo repo GitHub và bật GitHub Pages (deploy từ `dist/`). Hỏi bố trước khi tạo repo/push — đây là thao tác công khai ra ngoài.

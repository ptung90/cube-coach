# Cube Coach — Khối 2×2×2

Ngày: 2026-11-29
Trạng thái: chờ duyệt
Dựa trên: `2026-11-28-cube-coach-design.md` (app hiện có) và `2026-11-28-cube-coach-intro-design.md` (phần Làm quen)

## 1. Mục đích và lý do

Anh Tùng muốn app dạy thêm **khối 2×2×2**, bên cạnh khối 3×3 đang có. Hai khối là **hai phần độc lập**:
- một bé có thể chỉ học 2×2 mà không cần biết 3×3;
- 2×2 dùng lại tài nguyên đã có, gồm công thức, khối 3D, gương, giọng đọc và cách tính ⭐.

Lý do kỹ thuật khiến việc này rẻ: trong cubing.js, 2×2 chính là 3×3 bỏ cạnh và tâm.
- Khối 2×2 có một nhóm mảnh duy nhất là `CORNERS` (8 góc, 3 hướng).
- Số thứ tự và màu của 8 góc trùng hệt 3×3.
- `z2` (lật khối cho trắng ở dưới) chạy được trên 2×2.

Đã kiểm tra trực tiếp bằng `cube2x2x2.kpuzzle()`.

Thành công nghĩa là: một bé chưa biết gì mở app, chọn 2×2, đi qua "Làm quen 2×2", rồi Tầng 1 và Tầng 2, và tự giải được khối 2×2 bằng 3 công thức đã có.

## 2. Mục tiêu / Không làm / Phản mục tiêu

**Mục tiêu**
- Ở màn "Chọn tầng" có hai nút lớn **3×3 | 2×2** để đổi khối. App nhớ khối dùng lần cuối của từng người.
- Bài 2×2 có đủ phần: Làm quen (4 thẻ), Tầng 1 (Mặt trắng), Tầng 2 (Mặt vàng). Mỗi bước có hình đích như 3×3.
- ⭐ của 2×2 tính riêng và không lẫn với 3×3.
- Gương, nút âm thanh và giọng đọc thu sẵn chạy y như 3×3.

**Không làm**
- Không dạy cách giải 2×2 nâng cao (Ortega, CLL, EG).
- Không thêm khối khác (4×4, Pyraminx…).
- Màn debug giữ nguyên, chỉ cho 3×3.
- Không chuyển hay đổi tên ⭐ 3×3 đang lưu.

**Phản mục tiêu** (có làm cũng coi như hỏng)
- Link 3×3 đang share (ví dụ `#/c/<id>/l/layer-1`) bị đổi hoặc hỏng, hoặc ⭐ 3×3 của bé bị mất.
- Một bước 2×2 mà bé làm đúng hướng dẫn vẫn có thể lặp mãi không xong (xem mục 5.3).
- Chữ hoặc câu đọc trong phần 2×2 nhắc tới "tâm" hay "cạnh", vì khối 2×2 không có hai loại mảnh này.
- Phần 3×3 chậm đi hoặc đổi luồng.

## 3. Các cách đã cân nhắc

1. **Một app, thêm "loại khối" làm tham số** ✅ (anh Tùng chọn).
   - Các module khối nhận `"3x3"` hoặc `"2x2"`: mảnh, mặt nạ màu, kiểm tra đích, khối 3D, hình nhỏ, gương, Làm quen.
   - Bài 2×2 là một file dữ liệu riêng.
   - Lợi: sửa một chỗ thì cả hai khối cùng được.
2. **Trang riêng `2x2.html`, dùng chung code.**
   - Lợi: hai khối có link riêng.
   - Hại: danh sách người và cài đặt bị tách hoặc phải đồng bộ.
   - Code vẫn phải nhận loại khối như cách 1, nên tốn hơn mà không được thêm gì.
3. **Chép các màn hình ra một bản 2×2.**
   - Lợi: nhanh lúc đầu.
   - Hại: mỗi lần sửa phải sửa hai nơi. Bỏ.

## 4. Chọn khối, đường dẫn, ⭐

### 4.1 Loại khối
`type CubeKind = "3x3" | "2x2"`. Mỗi loại ứng với một puzzle của cubing.js: `"3x3x3"` và `"2x2x2"`.

### 4.2 Đường dẫn
Dạng 3×3 giữ nguyên từng ký tự. 2×2 chèn `/2x2` ngay sau người:

| Màn | 3×3 (như cũ) | 2×2 |
|---|---|---|
| Chọn tầng | `#/c/<id>` | `#/c/<id>/2x2` |
| Làm quen | `#/c/<id>/intro/<n>` | `#/c/<id>/2x2/intro/<n>` |
| Bước / case | `#/c/<id>/l/…/s/…/k/…` | `#/c/<id>/2x2/l/…/s/…/k/…` |

- Mọi route gắn với một người đều có thêm trường `cube: CubeKind`.
- `resolveRoute` vẫn lùi về màn cha gần nhất còn hợp lệ, nhưng tra id trong bài của đúng khối đó.
- Số thẻ Làm quen hợp lệ: 1..5 với 3×3, 1..4 với 2×2. Số sai thì về thẻ 1.

### 4.3 Nhớ khối
- Store có thêm `lastCube(childId): CubeKind` (mặc định `"3x3"`) và `setLastCube(childId, cube)`.
- Chạm vào một người ở màn danh sách sẽ mở màn chọn tầng của khối dùng lần cuối.
- Mở màn chọn tầng của khối nào (bằng nút hay bằng link) thì ghi nhớ khối đó.
- Người mới thêm vẫn vào Làm quen 3×3, thẻ 1, như hiện nay.

### 4.4 ⭐
- Khóa ⭐ của 3×3 giữ nguyên `layer/step/case`.
- Khóa của 2×2 có tiền tố: `2x2/layer/step/case`.
- Không chuyển dữ liệu cũ.

### 4.5 Màn "Chọn tầng"
Dưới thanh tiêu đề có một nút chọn hai phần, to, dễ chạm (≥ 44 px). Khối đang chọn được tô đậm.

```
‹  Chọn tầng                    🔊  🐻 Bin
┌──────────┬──────────┐
│ ▦ 3×3    │ ▪ 2×2    │
└──────────┴──────────┘
[👋 Làm quen]  [1 Tầng 1 ⭐0/4]  [2 Tầng 2 ⭐0/5]
```

- Đổi khối thì đổi route. Màn được vẽ lại với các tầng của khối mới, và thẻ "Làm quen" dẫn tới Làm quen của khối đó.
- Thẻ Làm quen nhấp nháy khi khối đó chưa có ⭐ nào. Cách tính như hiện tại, nhưng theo từng khối.
- Câu chào giữ nguyên ("Chào {you}. {You} học tầng nào?").

## 5. Bài 2×2 (`src/data/beginner-2x2.json`)

### 5.1 Nguyên tắc chung
- Cùng cấu trúc `Lesson` như 3×3.
- Chỉ dùng các nhóm mảnh `white-corners`, `yellow-corners` và selector góc lẻ. Dùng selector cạnh hay tâm trong bài 2×2 là lỗi.
- Công thức và setup lấy lại từ các bước góc của 3×3.
- Chữ và câu đọc viết riêng, không nhắc "tâm" hay "cạnh".
- Trên 2×2, **"đúng chỗ"** của một góc nghĩa là hai màu bên của nó trùng với hàng bên dưới (hoặc với góc trắng bên cạnh, ở Tầng 1).

### 5.2 Tầng 1 — Mặt trắng
`id: layer-1`, title "Tầng 1", subtitle "Mặt trắng", say "Tầng một. Mặt trắng."

Có một bước `white-corners`, "Góc trắng":

**Thông số bước**

| Trường | Giá trị |
|---|---|
| say | "Bước một. Đưa từng góc trắng xuống. Góc đầu tiên đặt đâu cũng được." |
| sideColors | true. Câu ghi chú riêng cho 2×2 (mục 5.5). |
| focus | `regular: [white-corners]` |
| keep | `[]` |
| goal | `solved [white-corners]` |
| goalShow | khối giải xong, chỉ tô góc trắng, nhìn từ dưới |

**Case** (giữ nguyên tên, công thức, setup, `repeat` và `next` của 3×3)
- `right`, `front`, `up`: hold là "Góc trắng ở trên, phía trước bên phải, ngay trên chỗ trống".
- `stuck`: hold là "Góc trắng đã ở dưới nhưng sai: đặt nó ở phía trước bên phải để lấy ra".

### 5.3 Tầng 2 — Mặt vàng
`id: layer-2`, title "Tầng 2", subtitle "Mặt vàng", say "Tầng hai. Mặt vàng."

**Bước 1: `yellow-corners-place`, "Góc vàng về chỗ"**

| Trường | Giá trị |
|---|---|
| say | "Bước một. Xoay mặt trên tìm góc vàng đúng chỗ, rồi đưa các góc còn lại về chỗ." |
| sideColors | true |
| focus | `regular: [yellow-corners]`, `dim: [white-corners]` |
| keep | `[white-corners]` |
| goal | `permuted [yellow-corners]`, **`allowAUF: true`** (trên 2×2 bé được xoay mặt trên) |

Case:
- `one`: công thức `U R U' L' U R' U' L`. Hold: "Xoay mặt trên tới khi đúng một góc đúng chỗ. Cầm góc đó ở phía trước bên phải. Chưa xong thì làm thêm lần nữa".
- `none`, next=`one`: cùng công thức. Hold: "Xoay mặt trên mà không thấy đúng một góc nào thì cầm cách nào cũng được, làm một lần rồi xem lại".

**Vì sao luật "đúng một góc" bắt buộc phải có.** Trên 3×3, các cạnh đã khóa mặt trên nên bé không xoay mặt trên ở bước này. Trên 2×2 thì có thể. Nếu bé xoay tới chỗ có **hai** góc đúng, công thức 3 góc sẽ không bao giờ giải xong.

Phép thử nhanh: hoán vị của 4 góc trên có 0, 1, 2 hoặc 4 góc đúng chỗ.
- Hoán vị lẻ luôn có 0 hoặc 2 góc đúng.
- Hoán vị chẵn có 0, 1 hoặc 4 góc đúng.

Nên luật "xoay tới khi **đúng một** góc đúng (hoặc cả bốn); không có thì làm một lần rồi xem lại" luôn dẫn về hoán vị chẵn và luôn xong. Có test chứng minh điều này (mục 8).

**Bước 2: `yellow-corners-twist`, "Lật góc vàng"**

| Trường | Giá trị |
|---|---|
| say | "Bước hai. Lật từng góc cho màu vàng hướng lên." |
| sideColors | false |
| focus | `regular: [white-corners]`, `topOnly: [yellow-corners]` |
| keep | `[]` |
| goal | `solved` cả 8 góc, `allowAUF: true` |
| goalShow | khối giải xong, tô cả 8 góc |

Case `right`, `front`, `demo`: công thức và setup như 3×3. Hold như 3×3, vì các câu đó không nhắc tâm hay cạnh. Ghi chú vẫn là "Hàng dưới bị lộn xộn là bình thường, làm hết các góc sẽ tự về."

**goalShow của `yellow-corners-place`:** setup là setup của case demo bước lật (giống 3×3). Hình cho thấy các góc đã về chỗ nhưng chưa lật đúng.

### 5.4 Thứ tự
Tầng 1, rồi Tầng 2 bước 1, rồi Tầng 2 bước 2. Xong bước 2 là xong khối.

### 5.5 Câu ghi chú màu bên cho 2×2
"Màu có thể khác — {you} xem góc này trùng màu với góc bên cạnh."

`SIDE_COLORS_NOTE` thành một câu riêng cho từng khối.

## 6. Làm quen 2×2 (4 thẻ)

Bố cục giống Làm quen 3×3: khối lớn bên trái, bảng bên phải, chấm điều hướng và nút ‹ Lùi / Tiếp ›.

| # | Tiêu đề | Khối hiện gì | Câu đọc |
|---|---|---|---|
| 1 | Chỉ có góc | Khối 2×2 đã giải, tô cả 8 góc; xoay `R U` chậm một lần sau 900 ms; "▶ Xem lại" | "Khối hai tầng chỉ có tám góc. Mỗi góc có ba màu." |
| 2 | Trắng ở dưới, vàng ở trên | 2 hình nhỏ: nhìn từ dưới (mặt trắng) và nhìn từ trên (mặt vàng) | "Mình làm mặt trắng ở dưới trước, rồi tới mặt vàng ở trên. Mặt nhìn vào {you} là mặt trước." |
| 3 | Thử xoay nhé | Nút cho các mặt dùng trong công thức 2×2 (R L U D), "↺ Về như cũ" | "{You} chạm vào nút để thử xoay từng mặt." (câu sẵn có) |
| 4 | Hai tầng là xong | 2 hình nhỏ: hình đích của bước cuối mỗi tầng, mỗi hình mở tầng đó | "Mình giải hai tầng, từ dưới lên. Bắt đầu với tầng một nhé." |

- Nút cuối là "Bắt đầu Tầng 1 ›" và mở Tầng 1 của 2×2.
- `facesInLesson` tính theo bài của từng khối.

## 7. Khối 3D, hình nhỏ, gương, giọng đọc

**Khối 3D, hình nhỏ, gương**
- Khối lớn ở màn case, hình nhỏ và khối của Làm quen dùng puzzle theo `cube`.
- Mặt nạ màu chỉ có nhóm `CORNERS` khi là 2×2.
- Gương chạy trên 2×2. Nếu cubing.js vẽ 2×2 với kích thước khác 3×3, chỉnh `GAP` và `SIZE` theo khối để gương không cắt vào khối và không bị cắt khung.

**Giọng đọc**
- `allPhrases()` gồm câu của cả hai bài và cả hai bộ Làm quen.
- Câu mới thu bằng `npm run voice` như hiện tại (HoaiMy, −10%).
- Câu nào trùng chữ với 3×3 thì dùng lại clip cũ, vì clip được đặt tên theo nội dung câu.

## 8. Ràng buộc và kiểm thử

**Ràng buộc**
- Không thêm thư viện. Dùng cubing@0.66.1, Vite và TypeScript như hiện tại.
- File nguồn dùng LF.
- Không đặt CSS `display` lên `twisty-player`.
- Câu đọc không chứa tên riêng và đều đi qua `src/voice/phrases.ts`.

**Kiểm thử**
- Các test dữ liệu bài hiện có chạy trên **cả hai** bài:
  - mỗi case, từ setup chạy công thức thì đạt đích của bước;
  - hình đích đạt đích;
  - màu tô phủ các mảnh của đích.
- Bài 2×2 chỉ dùng selector góc.
- Luật "đúng một góc" (mục 5.3) được chứng minh bằng test:
  - với mặt trắng đã xong và các góc vàng đã đúng hướng, thử **mọi** hoán vị của 4 góc vàng;
  - mô phỏng bé: xoay U tới vị trí **đầu tiên** có đúng 1 góc (hoặc 4); không có thì làm công thức một lần;
  - khi đã có đúng 1 góc, bé **giữ nguyên** cách cầm (góc đó ở phía trước bên phải, không xoay mặt trên nữa) và làm lại công thức tới khi xong;
  - phải về đúng chỗ sau tối đa 3 lần làm công thức.

  Câu hold của case `one` phải nói rõ ý "giữ nguyên, làm thêm lần nữa". Lý do: công thức không làm xê dịch góc đúng, còn nếu bé xoay mặt trên sang một vị trí "đúng một góc" khác thì có thể lặp mãi.
- Router:
  - mọi hash 3×3 hiện có cho ra đúng route như trước, và `toHash` trả về đúng chuỗi cũ;
  - hash 2×2 đi một vòng (route → hash → route) không đổi;
  - id sai lùi về màn cha của đúng khối.
- Store: ⭐ của 2×2 không làm đổi số ⭐ của 3×3, và ngược lại; `lastCube` mặc định là 3×3 và được nhớ.
- Giọng: test `voice` hiện có tự phủ câu mới, nghĩa là mỗi câu có clip và không có clip thừa.

## 9. Để lại cho người làm
- Cách truyền `cube` qua các module: tham số, hay một đối tượng "bài + khối".
- Cách đặt tên file và hàm.
- Kiểu dáng nút 3×3 | 2×2, miễn đúng mục 4.5.
- Tinh chỉnh chữ hiển thị trên thẻ, miễn ngắn (≤ ~10 chữ một dòng) và không nhắc tâm hay cạnh.

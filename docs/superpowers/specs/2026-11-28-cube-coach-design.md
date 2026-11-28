# Cube Coach — Thiết kế

Ngày: 2026-11-28
Trạng thái: chờ duyệt

## 1. Mục đích và lý do

App web giúp **bố dạy hai con (6 và 7 tuổi) giải Rubik 3×3 theo phương pháp tầng cho người mới** (beginner layer-by-layer).

- Bố là người dạy trực tiếp. App là **công cụ tra cứu + luyện tập**, không phải giáo viên tự động.
- Bé xoay trên **khối thật**. Khi gặp một tình huống, bé **tự nhận diện case** trên lưới hình trong app, bấm vào, xem công thức chạy **3D từng bước**.
- Khối 3D **chỉ tô màu các mảnh cần chú ý**, còn lại xám/ẩn, để bé không bị rối.
- Bé đọc được nhưng lười đọc → **giọng đọc tiếng Việt** cho mọi bước, chữ ít và to.
- Bé chưa biết ký hiệu nhưng phải học → mỗi bước xoay hiện **mũi tên/tên dễ hiểu + ký hiệu chuẩn (`R`, `U'`) cạnh nhau**.

Thành công = hai bé tự mở app, tìm đúng case đang gặp, làm theo và giải được khối mà không cần bố đọc giúp.

## 2. Mục tiêu / Không làm / Phản mục tiêu

**Mục tiêu (v1)**
- Đủ **3 tầng / 8 bước** của phương pháp người mới (mục 5.3), khoảng 15–20 case.
- Chọn case bằng **lưới hình** (mỗi ô là khối nhỏ đã mask màu, đúng trạng thái case).
- Trang case: player 3D, cách cầm khối, danh sách bước xoay (mũi tên + tên Việt + ký hiệu), điều khiển tới/lui/phát lại, đọc tiếng Việt.
- **Hồ sơ riêng cho từng bé**, đánh dấu ⭐ case đã thuộc.
- Chạy tốt trên iPad (cảm ứng, chữ to).

**Không làm (v1)**
- Không có thuật toán giải tự động, không quét camera, không nhập màu 54 ô.
- Không backend, không tài khoản, không đồng bộ giữa thiết bị.
- Không phương pháp nâng cao (CFOP, F2L đầy đủ, full OLL/PLL), không 2×2.
- Không PWA/offline ở v1 (để sau).

**Phản mục tiêu** (chạy được nhưng vẫn coi là hỏng)
- Màn hình nhiều chữ, bé phải đọc mới dùng được.
- Bé xoay góc nhìn rồi mất phương hướng so với khối thật mà không có cách quay về góc chuẩn.
- Màu focus không khớp với case → bé chọn nhầm case.
- Công thức trong dữ liệu sai (chạy xong không đưa về đúng trạng thái).

## 3. Ràng buộc

- Thiết bị: **iPad (Safari)** cho hai bé + máy tính Windows của bố để dev.
- Khối thật của bé dùng **bảng màu chuẩn** (trắng–vàng, xanh dương–xanh lá, đỏ–cam đối nhau).
- Bố quen TypeScript/Angular.
- `cubing` npm (bản mới nhất 0.66.1 tại thời điểm viết) yêu cầu ES module, Node ≥ 22.3 khi build.
- Nhiều tính năng của `<twisty-player>` có tiền tố `experimental-` → có thể đổi giữa các phiên bản. **Khoá cứng phiên bản** trong `package.json`.

## 4. Các cách đã cân nhắc

| Cách | Ưu | Nhược |
|---|---|---|
| **A. Vite + TypeScript + `cubing` (npm)** ✅ đã chọn | Nhẹ, build ra web tĩnh, đưa lên GitHub Pages dễ, thêm PWA sau dễ | Thêm một bộ công cụ build nhỏ |
| B. Một file HTML + `cubing.js` từ CDN | Không cần cài gì | `cubing.js` dùng web worker + import động, chạy từ CDN dễ lỗi; khó quản lý khi có hồ sơ + nhiều bài |
| C. Angular (+ Capacitor) | Stack quen, đóng gói native sau này | Quá nặng cho vài màn hình, không mang lại gì thêm cho hai bé |

Bố đã chọn **A**. Dữ liệu JSON và `<twisty-player>` dùng lại được nếu sau này chuyển sang C.

## 5. Những gì đã quyết

### 5.1 Từ ngữ và cấu trúc (bố đã chốt)

Hai cấp, rồi tới case:

- **Tầng** (3 tầng, theo hàng của khối thật): Tầng 1 = mặt trắng + hàng 1 · Tầng 2 = hàng 2 · Tầng 3 = hàng 3 + mặt vàng.
- **Bước** — mỗi tầng chia nhỏ thành các bước (mục 5.3).
- **Case** — mỗi bước có vài case để bé chọn trên lưới.

(Để không nhầm với "bước", mỗi lần xoay trong công thức gọi là **"nước xoay"**.)

### 5.2 Luồng màn hình

```
[Chọn bé]  →  [3 tầng]     →  [Các bước của tầng]  →  [Lưới case]   →  [Trang case]
 Bin | Na      Tầng 1 ⭐3/6     1. Bông hoa ⭐2/3       ┌──┐┌──┐┌──┐      player 3D
               Tầng 2 ⭐0/2     2. Dấu cộng trắng        │▦ ││▦ ││▦ │      "Cạnh trùng màu tâm trước, đi sang phải" 🔊
               Tầng 3 ⭐0/9     3. Góc trắng             └──┘└──┘└──┘      ← [R ⬆ Phải lên] →  ▶ ↺
                                                                          [ Con thuộc rồi ⭐ ]
```

- **Chọn bé:** 2 nút to có tên/ảnh đại diện (bố đặt tên trong cài đặt đơn giản). Có thể thêm bé.
- **3 tầng:** thẻ to, hình khối minh hoạ hàng nào đang làm + tiến độ ⭐ của bé đang chọn.
- **Các bước của tầng:** danh sách thẻ "1, 2, 3…" theo thứ tự làm, mỗi thẻ có hình nhỏ của mục tiêu bước đó + tiến độ ⭐. **Tầng chỉ có một bước (Tầng 2) thì bỏ qua màn này**, vào thẳng lưới case.
- **Lưới case:** mỗi ô là một khối nhỏ ở **đúng trạng thái case** với mask màu của bước, kèm tên ngắn. Chạm vào → trang case. Mở lưới thì đọc tên bước.
- **Trang case:**
  - Player 3D lớn, mở ra ở **góc nhìn chuẩn** (giống hướng bé cầm). **Cho phép kéo để xoay góc nhìn** (chuột trên máy tính, ngón tay trên iPad) để xem mặt sau/mặt dưới — chỉ xoay góc nhìn, không xoay mặt khối. *(bố yêu cầu)*
  - Nút **"Về góc chuẩn"** luôn hiện; khi bấm tới/lui/phát công thức thì góc nhìn tự về chuẩn để bé so với khối thật. Giới hạn góc nghiêng (`camera-latitude-limit`) để khối không bị lật ngược khó hiểu.
  - Hiện mặt ẩn bằng hint facelets nếu giúp nhận diện.
  - Câu "cách cầm" + nút 🔊.
  - Nước xoay hiện tại: **mũi tên/biểu tượng + tên Việt + ký hiệu**; danh sách tất cả nước xoay nhỏ bên dưới, nước hiện tại được tô.
  - Nút: lùi 1 nước, tới 1 nước, phát hết, làm lại từ đầu. Mỗi lần sang nước mới thì đọc tên nước đó.
  - Nút "Con thuộc rồi ⭐" (bật/tắt), lưu theo bé.
  - Tốc độ animation chậm (khoảng 1 giây/nước).

### 5.3 Tầng, bước và case (beginner method)

Công thức dưới đây là bản ứng viên chuẩn của phương pháp người mới. **Mọi công thức phải được kiểm chứng** (mục 5.7) trước khi coi là xong.

**Tầng 1 — Mặt trắng + hàng 1**

| Bước | Màu focus | Case (dự kiến) | Công thức |
|---|---|---|---|
| 1. Bông hoa (cạnh trắng quanh tâm vàng) | cạnh trắng | cạnh trắng ở hàng giữa / hàng dưới / hàng trên bị lật | trực quan, 1–3 nước |
| 2. Dấu cộng trắng | cạnh trắng + màu bên | căn màu bên trùng tâm rồi đưa xuống | xoay trên cho trùng, rồi `F2` |
| 3. Góc trắng | góc trắng + 2 màu bên của ô đích | trắng quay phải / trắng quay trước / trắng hướng lên; góc kẹt sai ở dưới | lặp `R U R' U'` (1, 3 hoặc 5 lần tuỳ case) |

**Tầng 2 — Hàng 2**

| Bước | Màu focus | Case (dự kiến) | Công thức |
|---|---|---|---|
| 1. Cạnh hàng giữa | cạnh hàng giữa | đưa sang phải / sang trái; cạnh kẹt sai chỗ | phải: `U R U' R' U' F' U F` · trái: `U' L' U L U F U' F'` |

**Tầng 3 — Hàng 3 + mặt vàng**

| Bước | Màu focus | Case (dự kiến) | Công thức |
|---|---|---|---|
| 1. Dấu cộng vàng | **chỉ màu vàng** mặt trên | chấm / chữ L / gạch ngang | `F R U R' U' F'` |
| 2. Xếp cạnh vàng | cạnh vàng + màu bên | hai cạnh đúng kề nhau / đối nhau | `R U R' U R U2 R'` |
| 3. Đưa góc vàng về đúng chỗ | góc vàng | không góc nào đúng / một góc đúng | `U R U' L' U R' U' L` |
| 4. Lật góc vàng | **chỉ màu vàng** | từng kiểu góc (xem dưới) | lặp `R' D' R D` |

Mỗi bước có thêm một "nước căn": **xoay mặt trên cho đến khi giống hình** trước khi làm công thức. Đây là chỗ trẻ hay kẹt nhất, nên trang case phải nói rõ.

**Tầng 3 – bước 4 (lật góc vàng)** *(Claude chọn)*: mỗi case là **một kiểu góc**: vàng quay sang phải / vàng quay ra trước. Công thức là "lặp `R' D' R D` **cho đến khi** vàng hướng lên" (2 hoặc 4 lần tuỳ kiểu góc, hiển thị đúng số lần), rồi `U` để đưa góc kế tiếp vào góc trước–phải. Trong lúc chạy **vẫn hiện các hàng dưới bị xáo** (không làm xám) và đọc trấn an: "Hàng dưới bị lộn xộn là bình thường, làm hết các góc sẽ tự về." Thêm một case minh hoạ cả bước (2 góc cần lật) để bé thấy hàng dưới tự về ở cuối.

### 5.4 Quy ước cầm khối và màu

- Suốt app: **trắng ở dưới, vàng ở trên**, mặt trước hướng về bé (riêng bước Bông hoa của Tầng 1 là cạnh trắng quanh tâm vàng ở trên — vẫn cùng hướng cầm).
- **Màu hai bên** (đã thống nhất với bố): app hiện khối với bảng màu chuẩn, một mặt trước cố định. Vì khi giải bé xoay cả khối liên tục, màu mặt trước thật có thể khác hình. Ở các bước có màu hai bên (Tầng 1 bước 2–3, Tầng 2, Tầng 3 bước 2–3), trang case và lưới luôn có câu ngắn + đọc: "Màu có thể khác — con xem mảnh này trùng màu tâm nào." Câu "cách cầm" mô tả theo **vị trí và tâm** ("cạnh trùng màu tâm trước, đi sang phải"), không gọi tên màu cố định.
- Mặc định `cubing.js` (theo docs) là **vàng ở D (dưới)**. Các stickering có sẵn cho hàng cuối (OLL/PLL/LL) được định nghĩa theo **mặt U**, còn Cross theo **mặt D**. Tức là mặc định của thư viện **ngược** với quy ước của app.
- Phải xử lý bằng một trong hai cách (xem 6. Rủi ro): xoay cả khối trong setup (`x2`/`z2`) nếu mask đi theo vị trí; hoặc dùng **mask tuỳ chỉnh từng mảnh** (`experimental-stickering-mask-orbits`). Việc này cần spike trước khi soạn dữ liệu.

### 5.5 Tên Việt cho từng nước xoay

| Ký hiệu | Tên đọc | Ký hiệu | Tên đọc |
|---|---|---|---|
| `R` | Phải lên | `R'` | Phải xuống |
| `L` | Trái xuống | `L'` | Trái lên |
| `U` | Trên qua trái | `U'` | Trên qua phải |
| `D` | Dưới qua phải | `D'` | Dưới qua trái |
| `F` | Trước xoay xuôi kim đồng hồ | `F'` | Trước xoay ngược kim đồng hồ |
| `X2` | (như trên, 2 lần) | | |

(Hướng "lên/xuống/trái/phải" là nhìn từ phía bé, mặt trước hướng về bé. Builder kiểm lại khớp với animation.)

Công thức lặp (`R U R' U'` ×3) đọc là "điệu lắc tay, 3 lần" thay vì đọc từng nước 12 lần; vẫn hiển thị từng nước.

### 5.6 Dữ liệu

Một file `src/data/beginner-3x3.json`, thêm tầng/bước/case không cần sửa code. Hình dạng (minh hoạ, builder chốt chi tiết):

```json
{
  "method": "beginner-3x3",
  "layers": [
    {
      "id": "layer-3",
      "order": 3,
      "title": "Tầng 3",
      "subtitle": "Hàng 3 + mặt vàng",
      "say": "Tầng ba. Hàng ba và mặt vàng.",
      "steps": [
        {
          "id": "yellow-cross",
          "order": 1,
          "title": "Dấu cộng vàng",
          "say": "Bước một. Làm dấu cộng vàng.",
          "focus": { "stickering": "…", "mask": "…" },
          "cases": [
            {
              "id": "L",
              "name": "Chữ L",
              "hold": "Đặt chữ L ở góc trái phía sau",
              "setup": "…",
              "alg": "F R U R' U' F'",
              "repeat": null,
              "next": "line"
            }
          ]
        }
      ]
    }
  ]
}
```

- `alg` là nguồn sự thật cho các nước xoay; tên Việt mỗi nước sinh từ bảng 5.5, không gõ tay từng case.
- `repeat` cho công thức lặp (Tầng 1 bước 3, Tầng 3 bước 4). `next` gợi ý case tiếp theo nếu làm xong vẫn chưa xong bước (ví dụ chấm → chữ L → gạch).
- **Trạng thái ban đầu của case** *(Claude chọn)*: trường `setup` (chuỗi nước xoay, áp lên khối đã giải để ra đúng trạng thái case). Nếu bỏ trống thì mặc định `setup = inverse(alg)` — chỉ đúng khi `alg` làm xong cả bước. Các case mà `alg` chỉ dẫn sang case khác (chữ L → gạch, đối nhau → kề nhau, "không góc nào đúng", các case Bông hoa) **bắt buộc** có `setup` riêng. Player dùng `experimental-setup-alg = setup`, `alg = alg`, anchor mặc định (start).

### 5.7 Kiểm chứng dữ liệu

- Một bài test tự động (dùng `cubing/kpuzzle` trong Node), với mỗi case: (1) trạng thái sau `setup` phải giữ nguyên các mảnh **đã xong của các bước trước**; (2) sau `setup + alg`, các mảnh đó vẫn nguyên **và** trạng thái đạt mục tiêu của case — xong bước, hoặc đúng bằng trạng thái của case `next`. Riêng Tầng 3 bước 4: chỉ kiểm điều kiện (1) ở đầu và "khối giải xong" ở cuối case minh hoạ cả bước.
- Bố/builder xem từng case trong trình duyệt bằng mắt trước khi đưa cho bé.

### 5.8 Hồ sơ bé và lưu trữ

- `localStorage` trên iPad: danh sách bé `{ id, name, avatar }` và ⭐ theo `{ childId, caseId }`. Tiến độ tầng/bước được tính từ ⭐ của case.
- Bọc mọi đọc/ghi trong try/catch; mất dữ liệu thì chỉ mất ⭐, app vẫn chạy.

### 5.9 Giọng đọc

- Web Speech API, `lang="vi-VN"`. iPad có sẵn giọng Việt (Linh) nên v1 **không cần file âm thanh tạo sẵn**.
- Safari trên iPad chỉ cho phát giọng sau một lần chạm của người dùng → lần đọc đầu tiên phải gắn với một cú chạm (ví dụ chạm chọn bé). Không tự đọc khi vừa tải trang.
- Nếu không tìm thấy giọng Việt (máy khác): ẩn nút 🔊 và hiện chữ to hơn. (File âm thanh tạo sẵn / ghi âm giọng bố là ý tưởng cho sau.)
- Kiểm tra trên chính iPad của bé ngay ở bản đầu tiên.

### 5.10 Triển khai

- Repo mới `D:\github\cube-coach` (git init), Vite + TypeScript.
- Build tĩnh, deploy GitHub Pages để mở trên iPad. Khi dev có thể mở qua IP LAN.

## 6. Rủi ro và việc cần spike trước

1. **Hướng màu và mask** (quan trọng nhất): kiểm tra trong trình duyệt xem
   - màu mặc định của `cubing.js` (U/F/D) là gì;
   - khi thêm `x2` vào `experimental-setup-alg`, stickering có sẵn (`Cross`, `OLL`, `F2L`…) đi theo mảnh hay đứng yên theo vị trí;
   - `experimental-stickering-mask-orbits` nhận chuỗi định dạng gì (đã xác nhận các giá trị mảnh: `regular`, `dim`, `oriented`, `ignored`, `invisible`…; chưa xác nhận cách parse chuỗi và tên orbit của 3×3).
   Kết quả quyết định cách khai báo `focus` trong JSON.
2. Góc nhìn: kéo xoay bằng chuột/ngón tay (mặc định của `<twisty-player>`), đặt góc chuẩn bằng `camera-latitude`/`camera-longitude`, "về góc chuẩn" bằng cách gán lại hai giá trị này — cần thử trên iPad xem kéo có lẫn với cuộn trang không.
3. Nhiều `<twisty-player>` trong một lưới (tới ~5 ô/bước) có thể nặng trên iPad → có thể dùng `visualization="2D"` hoặc ảnh chụp tĩnh cho lưới.
4. Hiệu năng `<twisty-player>` (WebGL) trên iPad Safari và việc giọng Việt hoạt động thật trên iPad của bé.

## 7. Để builder quyết

- Có dùng framework UI hay vanilla TS + router hash đơn giản.
- Thiết kế hình ảnh (màu, font, icon mũi tên), miễn là chữ to, ít chữ, nút to cho tay trẻ.
- Cấu trúc thư mục, cách chia module.
- Chi tiết schema JSON (giữ nguyên các ý ở 5.6).
- Danh sách case chính xác trong từng bước (giữ đúng tinh thần 5.3), miễn là mỗi case đều được kiểm chứng.

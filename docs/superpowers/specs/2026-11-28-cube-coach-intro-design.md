# Cube Coach — Phần "Làm quen" cho người mới

Ngày: 2026-11-28
Trạng thái: chờ duyệt
Dựa trên: `2026-11-28-cube-coach-design.md` (app hiện có)

## 1. Mục đích và lý do

Anh Tùng muốn **chia sẻ link app cho vài bé khác**. Các bé này **chưa biết gì về Rubik** và **không có anh ngồi cạnh dạy**.

App hiện tại giả định đã có người chỉ trước những điều sau:
- khối gồm tâm, cạnh, góc, và tâm không đổi chỗ;
- cách cầm khối: trắng ở dưới, vàng ở trên;
- ký hiệu R, U, F nghĩa là gì;
- thứ tự các bước;
- xong một bước thì khối trông ra sao.

Phần mới lấp những chỗ đó **bằng hình là chính, chữ thật ít**. Mỗi màn chỉ có một khối 3D, một câu chữ ngắn và một câu đọc.

Thành công = một bé chưa từng chơi Rubik tự mở link, đi qua "Làm quen", rồi vào Tầng 1 mà biết mình đang cầm khối đúng và hiểu "Phải lên" là xoay mặt nào.

## 2. Mục tiêu / Không làm / Phản mục tiêu

**Mục tiêu**
- Một mục **"Làm quen"** đứng trước Tầng 1 ở màn chọn tầng, gồm 5 thẻ (mục 4).
- Ở màn chọn case của mỗi bước, có một **hình đích**: "Xong bước này trông như vầy" (mục 5).
- Mọi câu đọc mới đều có file thu sẵn, giọng HoaiMy như hiện tại.

**Không làm**
- Không làm chế độ dẫn đường tự động sang bước sau (cách B, để sau nếu cần).
- Không làm video tự chạy.
- Không giải thích ký hiệu nâng cao (M, E, S, x, y, z, B).
- Không dạy cách nhận diện case: lưới hình hiện có đảm nhận việc đó.
- Không đếm ⭐ cho phần Làm quen.

**Phản mục tiêu** (có làm cũng coi như hỏng)
- Màn nào cũng phải có người lớn giảng mới hiểu.
- Đoạn chữ dài hơn khoảng 10 chữ trên một thẻ.
- Làm đổi hay chậm luồng hiện có (chọn tầng → bước → case).

## 3. Cách làm đã chọn

| Cách | Nội dung | Kết quả |
|---|---|---|
| **A. Làm quen + hình đích** | 5 thẻ tương tác trước Tầng 1, cộng một hình đích cho mỗi bước | **Đã chọn**: lấp đúng chỗ người mới bị bí, dùng lại khối 3D, cách tô màu và giọng thu sẵn đang có |
| B. A + chế độ dẫn đường | Xong mỗi bước, app hỏi "giống hình này chưa?" rồi tự sang bước sau | Để sau: gần gấp đôi khối lượng việc |
| C. Video hướng dẫn tự chạy | Khối 3D tự diễn, có giọng đọc | Bỏ: không tương tác, khó tua lại |

## 4. Năm thẻ "Làm quen"

Mỗi thẻ là một màn riêng, bố cục giống màn case:
- bên trái là khối 3D lớn, kéo xoay được, có nút "🎯 Về góc chuẩn";
- bên phải là câu chữ ngắn, nút 🔊 đọc lại, và các nút của thẻ;
- dưới cùng là nút **‹ Lùi** / **Tiếp ›** và 5 chấm cho biết đang ở thẻ nào.

Khi mở thẻ, app tự đọc câu của thẻ. Chữ trên thẻ dùng `{you}` như các màn khác. Câu đọc nào cũng có cả bản "con" và "bạn" được thu sẵn.

| # | Khối 3D | Chữ trên thẻ (gợi ý) | Tương tác |
|---|---|---|---|
| 1 | Khối đã giải, đổi màu theo chip đang chọn | "Tâm · Cạnh · Góc" | Ba chip **Tâm / Cạnh / Góc**. Chạm chip nào thì chỉ tô màu loại mảnh đó (tâm luôn có màu), app đọc một câu ngắn, ví dụ "Cạnh có hai màu", "Góc có ba màu". Khi mở thẻ, chip Tâm được chọn sẵn. |
| 2 | Khối đủ màu, tự xoay vài nước khi mở thẻ | "Tâm không bao giờ đổi chỗ" | Khi mở thẻ, khối chạy một chuỗi xoay ngắn mà không đọc tên nước, ví dụ `R U F' L D'`. Có nút **▶ Xem lại**. Câu đọc: "Xoay mấy thì tâm vẫn ở yên. Màu tâm là màu của mặt đó." |
| 3 | Hai hình nhỏ cạnh nhau: một nhìn từ dưới (thấy mặt trắng), một nhìn từ trên (thấy mặt vàng) | "Trắng ở dưới, vàng ở trên" | Không có nút riêng. Câu đọc: "Cầm khối cho tâm trắng ở dưới, tâm vàng ở trên. Mặt nhìn vào {you} là mặt trước." |
| 4 | Khối đủ màu | "Thử xoay nhé" | Mỗi mặt dùng trong các công thức (**R, L, U, D, F**, lấy từ dữ liệu bài học) có một hàng hai nút: chiều xuôi và chiều ngược. Mỗi nút hiện mũi tên và ký hiệu, ví dụ `⬆ R` / `⬇ R'`. Chạm nút thì khối xoay đúng nước đó, cộng dồn từ trạng thái hiện tại, app đọc tên nước ("Phải lên"), và ký hiệu hiện to. Có nút **↺ Về như cũ**. |
| 5 | Ba hình nhỏ: khối sau Tầng 1, sau Tầng 2, sau Tầng 3 | "Ba tầng là xong" | Chạm một hình thì vào tầng đó. Nút chính là **"Bắt đầu Tầng 1 ›"**. Câu đọc: "Mình giải từng tầng, từ dưới lên. Bắt đầu với tầng một nhé." |

Hình của thẻ 5 chính là hình đích của bước cuối trong mỗi tầng (mục 5).

**Màn chọn tầng** có thêm thẻ **"Làm quen"** đứng đầu, đánh số 0 hoặc gắn biểu tượng 👋. Nếu người đang dùng chưa có ⭐ nào, thẻ này được làm nổi bật (viền nhấp nháy nhẹ) để người mới biết bắt đầu từ đâu.

**Đường dẫn:** `#/c/<child>/intro/<n>` với n = 1..5. Nếu n sai, app về thẻ 1, theo cách `resolveRoute` đang lùi về trang cha hợp lệ gần nhất.

**Lần đầu mở link** *(quyết định của người viết)*: trên máy mới, màn đầu tiên là "Ai học hôm nay?". Lúc này chỉ có nút "Thêm người": gõ tên, gõ năm sinh, chọn hình. Phần này giữ nguyên, vì gõ tên vẫn cần người lớn hoặc bé lớn làm giúp. Thay đổi duy nhất: **vừa tạo người xong** (sau khi đóng màn chọn hình), app **mở thẳng thẻ Làm quen số 1** cho người đó, thay vì về lại danh sách. Màn chọn hình có thêm một câu đọc: "Chọn một hình cho {you} nhé."

## 5. Hình đích của mỗi bước

Ở màn chọn case, phía trên lưới, có một hình nhỏ kèm nhãn **"🎯 Xong bước này:"**. Hình cho thấy khối trông ra sao khi xong bước đó, chỉ tô màu các mảnh mà bước đó đã xếp xong.

- Dữ liệu: mỗi bước có thêm `goalShow: { setup?: string; focus: Focus; view?: "top" | "bottom" }`. Mặc định `setup` là khối đã giải, `view` là `"top"`.
- **Quy tắc tô màu** *(quyết định của người viết)*: tô màu **mọi mảnh đã xếp xong tính tới hết bước đó**, kể cả mảnh của các bước trước. Bé thấy khối "lớn dần" qua từng bước. Mảnh chưa xếp thì ẩn.
  - **Bông hoa:** setup đưa bốn cạnh trắng lên quanh tâm vàng (`F2 R2 B2 L2` sau `z2`), chỉ tô cạnh trắng.
  - **Dấu cộng trắng, Góc trắng, Cạnh hàng giữa:** khối đã giải, `view: "bottom"`. Nhìn từ dưới lên thì thấy mặt trắng và hàng bên.
  - **Dấu cộng vàng:** tô đủ ba lớp dưới, cạnh vàng chỉ tô mặt trên (`topOnly`).
  - **Xếp cạnh vàng:** tô đủ ba lớp dưới và cạnh vàng.
  - **Góc vàng về chỗ:** setup đặt góc vàng đúng chỗ nhưng **chưa quay đúng mặt**, vì bước này chỉ cần đúng chỗ. Tô tất cả.
  - **Lật góc vàng:** khối đã giải, tô tất cả.
- `view: "bottom"` nghĩa là camera nhìn từ dưới (vĩ độ âm), khác góc nhìn của hình case. Thẻ 5 dùng góc nhìn này cho hình "sau Tầng 1".
- **Kiểm tra tự động:** với mọi bước, đi từ trạng thái gốc theo `goalShow.setup` phải thỏa đúng `goal` của bước đó (dùng `applyFromStart` và `meets` có sẵn). Nhờ vậy hình đích không thể vẽ sai.

## 6. Giọng đọc

- Mọi câu mới được dựng trong `src/voice/phrases.ts`, giống các câu hiện có, rồi chạy `npm run voice` để thu thêm file.
- Test `voice.test.ts` hiện có sẽ báo lỗi nếu câu nào thiếu file.
- Thẻ 4 dùng lại các câu tên nước đã thu sẵn: `allPhrases` đã liệt kê đủ cả 6 mặt, mỗi mặt 3 kiểu xoay.

## 7. Ràng buộc

- Chạy trên iPad Safari, cảm ứng, chữ to. Không đặt `display` bằng CSS lên `twisty-player`.
- Một màn không nên có quá khoảng 5 khối 3D, để iPad không bị ì. Màn "Góc trắng" có 4 case cộng 1 hình đích là đúng mức tối đa *(quyết định của người viết)*.
- Không đổi dữ liệu người dùng: vẫn giữ khóa localStorage `cube-coach:v1`, không thêm trường bắt buộc.
- Mọi câu đọc phải nằm trong danh sách thu sẵn và không chứa tên người.

## 8. Phần để người làm tự quyết

- Mũi tên, màu sắc, bố cục chi tiết của từng thẻ, theo phong cách hiện có.
- Chuỗi xoay chính xác ở thẻ 2.
- Câu chữ chính xác của các câu đọc, miễn là ngắn, giữ đúng ý ở mục 4 và gọi người học bằng "con" hoặc "bạn".
- Cách cập nhật mask và chạy nước xoay trên player: mở rộng `mountCasePlayer` hay tạo player riêng cho phần Làm quen.

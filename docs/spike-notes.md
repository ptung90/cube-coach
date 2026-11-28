# Spike notes (Task 1) — 2026-11-28, cubing@0.66.1

Kiểm bằng `spike.html` trong trình duyệt của Claude (WebKit) + test Node.

1. **Màu mặc định:** U trắng, F xanh lá, R đỏ, D vàng, L cam, B xanh dương. Sau setup `z2`: U vàng, F xanh lá, R cam, D trắng, L đỏ.
2. **Thứ tự orbit (kpuzzle, xác nhận bằng cách áp từng move trong Node):**
   - EDGES: 0 UF, 1 UR, 2 UB, 3 UL, 4 DF, 5 DR, 6 DB, 7 DL, 8 FR, 9 FL, 10 BR, 11 BL
   - CORNERS: 0 UFR, 1 URB, 2 UBL, 3 ULF, 4 DRF, 5 DFL, 6 DLB, 7 DBR
   - CENTERS: 0 U, 1 L, 2 F, 3 R, 4 B, 5 D
   - `pattern.patternData[orbit].pieces[pos]` = mảnh đang nằm ở vị trí `pos`; `orientation[pos]` tương ứng. Cạnh 2 orientation, góc 3, tâm 4.
3. **Mask:** gán **object** qua property `player.experimentalStickeringMaskOrbits = {...}` chạy tốt. Mask **đi theo danh tính mảnh** (chỉ số = vị trí của mảnh ở trạng thái giải), kể cả sau `z2` trong setup. Mảng `facelets` theo từng mảnh: cạnh 2, góc 3, **tâm 1**.
4. **Facelet 0** của mảnh U/D là sticker U/D (trắng/vàng). Mask `["regular","ignored"]` cho cạnh vàng = chỉ hiện ô vàng, cạnh bên xám → dùng cách này thay cho `oriented`.
   - `oriented` hiện màu **xanh ngọc** (không phải màu thật) → không dùng cho trẻ.
   - Stickering có sẵn (`OLL`...) đi theo danh tính mảnh gốc (OLL = mảnh trắng gốc), sai với quy ước vàng-trên → không dùng.
5. **Ký hiệu sau `z2`:** `R` xoay mặt đang ở bên phải (cam) — tương đối theo hướng mới ✓.
6. **Phát:** có `play()`, `pause()`, `jumpToStart()`, `jumpToEnd()`. Timeline: **1 nước = 1000 ms ở `tempoScale` 1** (`experimentalModel.timeRange.get()`). Thời lượng thật = 1000 / tempoScale ms. Chọn `tempoScale = 1` (≈ 1 giây/nước). Trong pane ẩn animation không chạy (rAF bị dừng) — không đo được tốc độ thật ở đây.
   - Lần render đầu có hiệu ứng fade-in ~3 s; `experimentalScreenshot()` trả data URL PNG (~290 KB) và ép render.
7. **Camera:** `cameraLatitude: 30, cameraLongitude: 30` cho góc nhìn trước + phải + trên giống mặc định. Dùng làm "góc chuẩn".
8. **Hiệu năng 7 player cùng lúc** trên máy dev: ổn. iPad: **chưa kiểm** (để Task 9).
9. **Giọng vi-VN trên iPad:** **chưa kiểm** (để Task 9).

Kéo xoay trên iPad (lẫn với cuộn trang?): **chưa kiểm** (để Task 9).

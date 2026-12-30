# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | `Làm bài Ex15 danh sách chờ từ starter-booking-app: chép hành vi, tự quyết điểm mơ hồ ra docs/specs/waiting-list.md, lập plan TDD có điểm dừng, làm lô 1 (đỏ → commit test → xanh → commit).` | Tạo `docs/specs/waiting-list.md` (AC1–AC5, Không làm), `docs/plan.md` 3 lô; viết `tests/waiting-list.test.js` cho AC1/AC3 đỏ 2/2; sửa `server/index.js` nhận `wait`, đặt `status='waiting'`, cho rời hàng `cancelled`; cả bộ 10/10 xanh. | Đọc lại test đỏ thấy AC3 có lỗi `app is not defined` do thiếu tham số destructure — sửa lại tham số trong test rồi chạy lại đỏ 2/2 đúng lý do (`201 !== 409`, `409 !== 201`), mới chấp nhận commit `12c0386`. |
| 2 | `Lô 2: thêm test AC2/AC4 (tự chuyển lượt FIFO, trùng một phần, hủy chuỗi); đỏ rồi commit test; sửa server cho xanh; thử bỏ kiểm tra trùng trong promote xem test có đỏ không.` | Thêm 3 test AC2/AC4, sửa `promote()` kiểm tra trùng trước mỗi lần chuyển, gọi trong giao dịch `BEGIN IMMEDIATE` khi hủy lịch `booked`; cả bộ 13/13. | Kiểm test đỏ lần đầu 3/5 đỏ do helper `cancel` dùng `scope: 'single'` nên không hủy chuỗi lặp — đổi helper sang `scope: 'following'` (commit riêng `1069cba`) rồi mới commit code `4498af8`. Chạy mutation bỏ clash check: 2 test AC2 đỏ (11/13), khôi phục lại 13/13. |
| 3 | `Lô 3: viết ui_check.py chạy Playwright trước khi có giao diện (đỏ), sau đó làm giao diện theo AC5: nút Vào danh sách chờ, nhãn Đang chờ, nút Rời hàng chờ, nhãn tải lại từ API.` | Viết `ui_check.py`, chạy đỏ `TimeoutError` nút `Vào danh sách chờ`; sửa `src/BookingForm.jsx`, `src/MyBookingsView.jsx`, `src/styles.css`; build lại và chạy UI 1/1. | Xem ảnh `evidence/ui-01..03.png`; thấy nhãn `Đang chờ · Lượt #5` dài hơn chuẩn `Đã đặt`/`Đã hủy` trong AGENTS nên rút gọn còn `Đang chờ` (số lượt vẫn có ở API), chạy lại build + UI + test đều đạt. |

## 2. Kết quả test

| Mốc | Lệnh | Tổng / đạt / lỗi | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Gốc | `npm test` | 8 / 8 / 0 | không | `0c7b411` |
| Đỏ 1 | `node --test tests/waiting-list.test.js` | 2 / 0 / 2 | `201 !== 409` (AC1), `409 !== 201` (AC3) | `0140c3b` |
| Xanh 1 | `npm test` | 10 / 10 / 0 | không | `12c0386` |
| Đỏ 2 | `node --test tests/waiting-list.test.js` | 5 / 2 / 3 | AC2/AC4 nhận `waiting` thay vì `booked` | `3f40517` |
| Xanh 2 | `npm test` | 13 / 13 / 0 | không | `4498af8` |
| Đỏ 3 | `python ui_check.py` | 1 / 0 / 1 | `TimeoutError: Locator.click ... Vào danh sách chờ` | — |
| Xanh 3 | `python ui_check.py` + `npm test` | UI 1/1, API 13/13 | không | `6e5317b` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Bỏ `if (clashStmt.get(...)) continue;` trong `promote()` (`evidence/05-mutation-no-clash-check.txt`) | **Đỏ** 2 test AC2 (`tests 13, pass 11, fail 2`): hai lượt cùng vào và lượt bắc qua 10:00 được đặt dù còn lịch | Khôi phục từ bản sao `server/index.js`, chạy lại `npm test` → 13/13 |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì:
  1. Test AC3 lần đầu tham chiếu `app` không có trong destructure tham số scenario (`app is not defined`) nên lần chạy đỏ đầu tiên không đỏ vì lý do nghiệp vụ.
  2. Helper `cancel` trong test dùng `scope: 'single'` nên AC4 (hủy chuỗi lặp) không hủy được buổi sau — test AC4 đỏ vì lý do test, không phải code.
  3. Giao diện lần đầu hiện nhãn `Đang chờ · Lượt #5`, lệch 6. trong AGENTS.
- Phát hiện bằng cách nào: đọc stack trace `evidence/01-red-batch1.txt` và `evidence/04-green-batch2.txt`; xem ảnh `evidence/ui-02-promotion.png` so với AGENTS.
- Đã xử lý và kiểm lại ra sao: sửa tham số destructure (commit `0916019`), đổi helper sang `scope: 'following'` (commit `1069cba`), rút gọn nhãn còn `Đang chờ`; chạy lại `npm test` 13/13 và `python ui_check.py` PASS.

## 5. Giải thích bằng lời của mình

- Test nào canh quy tắc, nó gửi gì và mong gì?
  - **AC1** gửi `POST /api/bookings` trùng giờ không `wait` → `409`; gửi lại `wait: true` → `201` + `status: 'waiting'` đúng id; gửi `wait: true` khi phòng trống → `409`; `wait` + `repeatWeekly` → `400`.
  - **AC2** đặt A, B, C chờ, D chờ; rời B (`cancelled`); hủy A → C thành `booked`, D vẫn `waiting`; hủy C → D thành `booked`. Ca trùng một phần: A 09–10, B 10–11, C chờ 09:30–10:30, D chờ 09–10; hủy A → B vẫn `booked`, C vẫn `waiting` (vì chồng B), D thành `booked`.
  - **AC3** rời hàng xong dòng vẫn còn `cancelled` trong `GET /api/bookings`, không kéo người khác.
  - **AC4** hủy cả chuỗi 2 tuần → lượt chờ ngày đầu và ngày sau được xét riêng, lượt chờ phòng khác không bị ảnh hưởng.
  - **AC5** `ui_check.py`: đặt lịch, vào hàng chờ, tải lại, quay lại, xác nhận hủy → lượt đầu `Đã đặt`, lượt sau `Đang chờ`, rời hàng → `Đã hủy` sau tải lại.
- Bộ test còn chưa canh điều gì?
  - Chưa thử nhiều yêu cầu hủy đồng thời từ nhiều tiến trình (chỉ một tiến trình Node + giao dịch SQLite).
  - Chưa canh `GET /api/rooms?date=...` không tính lượt `waiting` là đã chiếm phòng (hành vi có sẵn vì truy vấn chỉ lọc `status = 'booked'`, nhưng chưa có test riêng).
  - Chưa canh hủy chuỗi lặp khi có nhiều phòng cùng ngày và hàng chờ ở nhiều phòng.
  - Chưa canh người chờ bấm `Vào danh sách chờ` khi vừa có người khác hủy (phòng trống trở lại → server trả `409`, form hiện lỗi — chưa có test UI cho nhánh này).

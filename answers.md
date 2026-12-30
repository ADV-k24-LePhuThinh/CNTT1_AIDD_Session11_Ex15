# Danh sách chờ khi phòng đã kín

Sinh viên: Lê Phú Thịnh — Lớp HCM-Ks24-CNTT1

Tài liệu: [đặc tả + tiêu chí nghiệm thu](docs/specs/waiting-list.md) · [kế hoạch TDD](docs/plan.md) · [nhật ký giao việc](ai-log.md)

## 1. Các quyết định cho điểm mơ hồ (tóm tắt, chi tiết ở đặc tả)

- **Ai tới lượt:** thứ tự đăng ký (id tăng dần) trong cùng phòng và ngày; người đứng trước chưa đủ chỗ (còn trùng một phần) thì nhường người sau đủ chỗ, vẫn giữ lượt chờ.
- **Tự đặt hay chỉ báo:** tự đặt ngay trong thao tác hủy, cùng một giao dịch SQLite (`BEGIN IMMEDIATE`).
- **Trùng một phần:** vẫn xếp hàng; khi xét lượt cần cả `[startTime, endTime)` trống, hai đầu chạm nhau hợp lệ.
- **Lịch lặp:** không xếp hàng cho lịch lặp (`wait` + `repeatWeekly` → `400`); hủy chuỗi xét lại từng ngày độc lập.
- **Người chờ bỏ:** rời hàng có xác nhận, dòng chuyển `cancelled`, không xóa, không kéo người sau lên.
- **Không làm:** đăng nhập/ưu tiên chức vụ, email/thông báo, đổi giờ, tự hết hạn, giữ chỗ trước.

## 2. Các lô TDD và bảng kết quả

| Lô | Tiêu chí | Đỏ (commit test) | Xanh (commit code) | Test / đạt / lỗi | Bằng chứng |
|---|---|---|---|---|---|
| 0 | — | — | `0c7b411` | 8 / 8 / 0 | `evidence/00-baseline.txt` |
| 1 | AC1, AC3 | `0140c3b` (sửa lại tham chiếu `app` ở `0916019` trước khi xanh) | `12c0386` | 10 / 10 / 0 | `01-red-batch1.txt`, `02-green-batch1.txt` |
| 2 | AC2, AC4 | `3f40517` (sửa helper `scope: 'following'` ở `1069cba`) | `4498af8` | 13 / 13 / 0 | `03-red-batch2.txt`, `04-green-batch2.txt` |
| 3 | AC5 | `ui_check.py` đỏ: `TimeoutError` không thấy nút `Vào danh sách chờ` | `6e5317b` | API 13/13, UI 1/1 | `06-red-batch3-ui.txt`, `07-green-batch3-ui.txt` |

### Điểm dừng và lý do (xem `docs/plan.md`)

1. Sau lô 1 — dừng khi đọc lại từ SQLite đúng trạng thái `waiting`/`cancelled`, vì lô sau dựa vào id và lịch sử dòng chờ.
2. Sau lô 2 — dừng để thử bỏ kiểm tra trùng trong `promote`; nếu test vẫn xanh phải sửa test trước khi làm giao diện. Kết quả: bỏ kiểm tra trùng → 2 test AC2 đỏ (`tests 13, pass 11, fail 2`, `evidence/05-mutation-no-clash-check.txt`), nên giữ nguyên và tiếp tục.
3. Sau lô 3 — dừng sau khi tải lại trang và đối chiếu dữ liệu, để loại trừ việc chỉ đổi state React.

## 3. Bốn việc kiểm khi xanh

| Việc | Kết quả |
|---|---|
| Test mới đỏ đúng lý do | Lô 1: `201 !== 409` (AC1) và `409 !== 201` (AC3); lô 2: AC2/AC4 đỏ vì lượt chờ không chuyển; lô 3: không tìm thấy nút |
| Cả bộ cũ còn xanh | 8 test starter vẫn xanh ở mọi lô (13/13 cuối cùng) |
| Đọc diff theo tiêu chí | Chỉ `server/index.js` ở lô 1–2; lô 3 chỉ `src/BookingForm.jsx`, `src/MyBookingsView.jsx`, `src/styles.css` |
| Build và tệp sắp commit | `npm run build` đạt sau lô 3; `git ls-files` không có `node_modules`, `dist`, `*.db` |

## 4. Thử làm hỏng "không chồng giờ" ở bước chuyển chờ → đặt

Bỏ dòng `if (clashStmt.get(...)) continue;` trong `promote` ở `server/index.js` (bản ghi `evidence/05-mutation-no-clash-check.txt`):

- Kết quả: `tests 13, pass 11, fail 2`.
- Đỏ: `AC2: hủy lịch tự chuyển lượt chờ theo thứ tự đăng ký` (cả C và D bị đặt cùng giờ) và `AC2: trùng một phần vẫn chờ...` (C bắc qua 10:00 được đặt dù B còn giữ 10:00–11:00).
- Đã khôi phục `server/index.js` và chạy lại: `tests 13, pass 13, fail 0`.

## 5. Kiểm tra giao diện

`ui_check.py` (Playwright + Chrome, chạy sau `npm run build`): đặt `Họp ban tổ chức`, đặt trùng hai lịch `Duyệt chương trình`, `Chuẩn bị sân khấu` → bấm `Vào danh sách chờ`, tải lại trang kiểm [hàng chờ `evidence/ui-01-queue.png`](evidence/ui-01-queue.png); bấm `Hủy lịch` → `Quay lại` giữ nguyên; `Xác nhận hủy` → `Duyệt chương trình` chuyển `Đã đặt`, lượt sau vẫn `Đang chờ` ([`evidence/ui-02-promotion.png`](evidence/ui-02-promotion.png)); `Rời hàng chờ` → `Xác nhận rời`, tải lại vẫn thấy `Đã hủy` trên màn hình 390px ([`evidence/ui-03-withdraw-mobile.png`](evidence/ui-03-withdraw-mobile.png)). Chạy lại bằng tay với trình duyệt thật theo cùng kịch bản; kết quả tự kiểm của người học chưa được xác nhận trong nhật ký này.

## 6. Chạy lại

`npm ci`, `npm test`, `npm run build`, `npm start` → http://localhost:5191. Chạy `python ui_check.py` nếu máy có Python Playwright + Chrome; script tự tạo CSDL tạm riêng.

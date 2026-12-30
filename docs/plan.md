# Kế hoạch TDD — Danh sách chờ

Mỗi lô: viết test đỏ → commit riêng tệp test → sửa code cho xanh → kiểm bốn việc (test mới đỏ đúng lý do, test cũ còn xanh, đọc diff, build/commit đúng phạm vi) → commit.

| Lô | Tiêu chí | Test trước (đỏ) | Code sau (xanh) | Điểm dừng và lý do |
|---|---|---|---|---|
| 1 | AC1, AC3 | `tests/waiting-list.test.js`: tạo lượt chờ khi trùng + `wait` khi trống + `wait` với lặp; rời hàng giữ dòng `cancelled`, đọc lại từ CSDL | `server/index.js`: nhận `wait`, đặt `status = 'waiting'`, cho hủy dòng `waiting`, không đẩy ai khi rời hàng | Dừng sau khi đọc lại trạng thái từ SQLite đúng — lô 2 dựa vào id và lịch sử dòng chờ. |
| 2 | AC2, AC4 | Thêm test: hủy lịch `booked` tự chuyển FIFO; trùng một phần vẫn chờ, người sau đủ chỗ được đặt; hủy chuỗi lặp xét từng ngày | `server/index.js`: hàm `promote` kiểm tra trùng trước mỗi lần chuyển, gọi trong giao dịch hủy | Dừng ở đây để cố tình bỏ kiểm tra trùng trong `promote`; nếu test vẫn xanh thì sửa test trước khi làm giao diện. |
| 3 | AC5 | `ui_check.py` (Playwright + Chrome): đặt lịch, vào hàng chờ, tải lại, hủy lịch, rời hàng — chạy trước khi có giao diện để thấy đỏ | `src/BookingForm.jsx`, `src/MyBookingsView.jsx`, `src/styles.css`: nút `Vào danh sách chờ`, nhãn `Đang chờ · Lượt #id`, nút `Rời hàng chờ`, tải lại danh sách sau hủy | Dừng sau khi tải lại trang và đối chiếu dữ liệu CSDL, để loại trừ việc chỉ đổi state React. |

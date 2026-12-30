# Danh sách chờ khi phòng đã kín

## 1. Vấn đề

Chị Linh: "Phòng kín thì cho người ta xếp hàng chờ, có người hủy thì tới lượt." Hiện tại đặt trùng giờ chỉ trả `409`. Cần hàng chờ có thứ tự, giữ được khi tải lại trang, và tự chuyển lượt khi có phòng trống — mà không phá hai quy tắc sẵn có: không xóa dòng lịch đã hủy, không bao giờ có hai lịch `Đã đặt` chồng giờ trong một phòng.

## 2. Các điểm mơ hồ — quyết định

| Điểm mơ hồ | Quyết định |
|---|---|
| Ai tới lượt | Xét theo thứ tự đăng ký (id tăng dần) trong cùng phòng và ngày. Không ưu tiên chức vụ. Người đứng trước nhưng chưa đủ chỗ (còn trùng một phần với lịch khác) thì nhường cho người sau đủ chỗ; người đó vẫn giữ lượt chờ. |
| Tự đặt hay chỉ báo | Tự đặt: khi một lịch `booked` bị hủy, hệ thống tự chuyển các lượt chờ đủ chỗ sang `booked` ngay trong cùng thao tác hủy. Không cần người chờ bấm xác nhận. |
| Trùng một phần giờ | Vẫn được xếp chờ. Khi xét lượt, cả khoảng `[startTime, endTime)` phải trống; hai đầu chạm nhau (`10:00` kết thúc, `10:00` bắt đầu) là hợp lệ. |
| Lịch lặp | Không xếp hàng cho lịch lặp: `wait=true` kèm `repeatWeekly=true` trả `400`. Hủy nhiều buổi trong chuỗi thì xét lại từng ngày vừa được giải phóng, độc lập với các phòng khác. |
| Người chờ đã bỏ | Tự rời hàng (bấm `Rời hàng chờ`, có xác nhận) → dòng chuyển `cancelled`, không xóa, không kéo người sau lên. |
| Vào hàng kiểu gì | Chỉ vào hàng khi đồng ý rõ: `POST /api/bookings` trùng giờ trả `409`; gửi lại cùng dữ liệu kèm `wait: true` → `201` kèm `{id, status: 'waiting'}`. Nếu lúc gửi `wait: true` mà phòng đã trống → `409` (người dùng tự đặt lại). |

## 3. Mô hình dữ liệu

Mỗi lượt chờ là một dòng trong bảng `bookings` với `status = 'waiting'` (không thêm bảng mới). Số `id` của dòng là số thứ tự cố định trong hàng chờ — không phải "còn bao nhiêu người đứng trước". Lịch chờ không chiếm phòng: mọi truy vấn trùng giờ chỉ xét `status = 'booked'`.

## 4. Tiêu chí nghiệm thu

| Mã | Thao tác | Kết quả mong đợi |
|---|---|---|
| AC1 | Đặt trùng giờ (không kèm `wait`) → `409`. Gửi lại kèm `wait: true` → `201`, `id` lượt chờ, dòng trong CSDL có `status = 'waiting'`. `wait: true` khi phòng trống → `409`, không tạo dòng. `wait: true` + `repeatWeekly: true` → `400`. | |
| AC2 | Hủy một lịch `booked` → xét hàng chờ cùng phòng + ngày theo id tăng dần, tự chuyển sang `booked` mọi lượt có khoảng giờ trống hoàn toàn. Lượt trùng một phần vẫn `waiting` và không chặn lượt sau đủ chỗ. Sau mỗi lần chuyển, kiểm lại trùng trước khi đặt lượt kế tiếp. Không bao giờ có hai dòng `booked` chồng giờ. | |
| AC3 | Tải lại trang (gọi lại `GET /api/bookings`) vẫn thấy lượt chờ (`waiting`) và lượt đã rời (`cancelled`). Rời hàng chờ (`PATCH .../cancel`) → dòng thành `cancelled`, vẫn còn trong CSDL, không bị xét lại khi có người hủy sau. Lịch `booked` đã hủy trước đó cũng giữ nguyên. | |
| AC4 | Hủy chuỗi lặp (`scope: 'following'`) → xét lại từng ngày vừa giải phóng theo hàng chờ của ngày đó, không ảnh hưởng phòng khác. | |
| AC5 | Trên giao diện `Lịch của tôi`: lượt chờ hiện nhãn `Đang chờ · Lượt #<id>` và nút `Rời hàng chờ` (có hộp xác nhận); sau khi hủy lịch hoặc rời hàng, danh sách tải lại từ API để người được tự chuyển hiện `Đã đặt` ngay, lượt sau vẫn `Đang chờ`. Trên form `Đặt phòng`, khi trùng giờ hiện nút `Vào danh sách chờ`. Tải lại trang dữ liệu vẫn đúng. | |

## 5. Không làm (Out-of-scope)

- Không đăng nhập, không phân quyền, không ưu tiên theo chức vụ.
- Không gửi email/thông báo đẩy khi tới lượt.
- Không cho người chờ đổi giờ, đổi phòng, hay tự tách một yêu cầu chờ thành nhiều đoạn.
- Không tự hết hạn lượt chờ theo thời gian.
- Không xếp hàng cho lịch lặp (chỉ chờ từng buổi đơn).
- Không giữ chỗ trước hay đặt cọc; không đổi quy tắc chống trùng giờ hiện có.
- Không sửa cách xử lý ngày giờ của starter.

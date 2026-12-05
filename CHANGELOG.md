# Nhật ký thay đổi (Changelog)

Tất cả các thay đổi đáng chú ý của **VAHA Market Android App** sẽ được ghi lại tại tệp này.

## [0.0.2-beta] - 2026-12-05

### Tính năng mới
- **Hệ thống thông báo trên Android**:
  - Tích hợp `@capacitor/local-notifications` kèm quyền `POST_NOTIFICATIONS` (Android 13+) và `VIBRATE` trong `AndroidManifest.xml`.
  - Tạo 3 kênh thông báo Android độc lập: **Đơn hàng & Giao dịch**, **Tin nhắn & Trả giá**, **Tin đăng & Săn kèo** cùng biểu tượng thanh trạng thái đơn sắc `ic_stat_vaha`.
  - Hỗ trợ chạm vào thông báo trên khay hệ thống để điều hướng thẳng tới chi tiết đơn hàng, cuộc trò chuyện hoặc tin đăng tương ứng.
  - Tự động đồng bộ bù thông báo chưa đọc khi người dùng quay lại ứng dụng từ nền và bổ sung phản hồi rung nhẹ khi có thông báo mới.
  - Thêm mục quản lý **Thông báo trên điện thoại** kèm nút **Gửi thử** trong trang **Tôi** (`/me`) và trang **Thông báo** (`/notifications`).
  - Điều chỉnh vị trí hộp thông báo nổi (toast) lên phía trên màn hình di động để không đè lên thanh tab dưới cùng.

### Sửa lỗi & Cải tiến
- **Bảng quản trị thành viên (Admin Members Panel)**:
  - Tách bạch rõ ràng giữa **giao dịch thành công** (`Bán thành công`, `Mua thành công` — chỉ tính các đơn ở trạng thái `COMPLETED` / `PAID_OUT`) và **lịch sử hoạt động tạo đơn** (bao gồm đơn đang xử lý, đã hủy, hết hạn, hoàn tiền).
  - Bố trí lại các chỉ số thành viên trong `MembersTab` thành các nhãn tách biệt (`whitespace-nowrap`) giúp hiển thị gọn gàng, không bị ngắt dòng gây nhầm số liệu trên màn hình nhỏ.
  - Bổ sung bảng tổng hợp 3 nhóm (**Giao dịch thành công**, **Đang xử lý**, **Lịch sử không thành công**) cùng bộ lọc theo vai trò (**Đơn mua / Đơn bán**) và kết quả trong tab **Lịch sử đơn** của `MemberDetailModal`.
  - Bổ sung migration đồng bộ phía backend (`022_admin_member_order_stats.sql` ở kho Web App) để đối chiếu lại `sold_count` / `bought_count` và trả về thống kê chính xác theo từng nhóm trạng thái.

### Sẵn sàng phát hành GitHub
- Loại bỏ mật khẩu keystore mặc định khỏi `android/app/build.gradle`; chuyển sang cấu hình qua `android/keystore.properties` (đã gitignore) hoặc biến môi trường.
- Bổ sung bộ tài liệu và cấu hình kho mã nguồn: `README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `android/keystore.properties.example`, `.github/workflows/ci.yml`, `.github/dependabot.yml`, mẫu Issue và Pull Request.
- Tăng phiên bản Android lên `versionCode 2` / `versionName "0.0.2-beta"`.

## [0.0.1-beta] - 2026-11-29

### Phát hành đầu tiên
- Khởi tạo ứng dụng Android bằng Capacitor 6 bọc trên giao diện React/Vite tối ưu cho di động.
- Thanh điều hướng 5 tab dưới cùng, trung tâm tài khoản di động (`/me`), hỗ trợ nút Back Android, tự ẩn thanh tab khi mở bàn phím ảo.
- Đăng nhập Google qua Chrome Custom Tabs và callback `vn.vahamarket.app://auth-callback`.
- Mở trực tiếp liên kết tin đăng `https://vahamarket.vercel.app/listing/*`, chia sẻ gốc và rung phản hồi.

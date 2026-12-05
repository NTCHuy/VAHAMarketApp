# Hướng dẫn đóng góp (Contributing)

Cảm ơn bạn đã quan tâm và muốn đóng góp cho **VAHA Market Android App**.

## Quy trình gửi Pull Request

1. Fork kho mã nguồn và tạo nhánh mới từ `main` (ví dụ: `fix/ten-sua-loi` hoặc `feat/ten-tinh-nang`).
2. Cài đặt phụ thuộc và tạo `.env` từ `.env.example` để chạy kiểm thử cục bộ:
   ```bash
   npm install
   cp .env.example .env
   npm run dev
   ```
3. Trước khi commit, chạy kiểm tra kiểu TypeScript, build web bundle và đồng bộ Capacitor:
   ```bash
   npm run lint
   npm run build
   npx cap sync android
   ```
4. Nếu có thay đổi liên quan đến mã nguồn Android hoặc quyền ứng dụng (`AndroidManifest.xml`, `build.gradle`, plugin Capacitor), vui lòng kiểm tra chạy thử trên máy thật hoặc Android Emulator.
5. Tạo Pull Request về nhánh `main` với mô tả rõ ràng về thay đổi, lý do và thiết bị/phiên bản Android đã kiểm thử.

## Quy ước giao diện và nội dung

- **Ngôn ngữ**: Tiếng Việt đơn giản, súc tích, dễ hiểu với người dùng di động.
- **Không dùng emoji**: Không chèn emoji vào giao diện, nút bấm, thông báo, tiêu đề hay tài liệu.
- **Hệ màu và bố cục**:
  - Giữ phong cách tối giản Light Mode (`#FBFBFD` / `#F5F5F7`) và Dark Mode (`#000000` / `#161617`), chữ `#1D1D1F`, màu nhấn `#0071E3` (`#2997FF` trên Dark Mode).
  - Không sử dụng nhóm lớp màu `slate-*`.
  - Mọi mã QR VietQR phải nằm trong khung nền trắng có khoảng đệm (`bg-white p-3`) để bảo đảm quét ổn định ở cả Dark Mode.
  - Bảo đảm vùng thao tác không bị che khuất bởi thanh điều hướng dưới cùng (`MobileBottomNav`) hoặc vùng an toàn (`safe-area-inset`).
- **Quy tắc cộng đồng**:
  - Giữ định hướng sàn trung gian **0% phí**, phi lợi nhuận; không thêm thông tin thu phí sàn vào giao diện người dùng.
  - Không yêu cầu hay thu thập giấy tờ tùy thân cá nhân và không gắn nhãn danh xưng cá nhân vào thông báo hệ thống.

## Quy ước kỹ thuật và bảo mật

- **Không sửa file cấu hình vận hành trong PR chung**: Tránh thay đổi giá trị riêng trong `src/constants/links.ts`, `src/constants/payment.ts`, `src/constants/banks.ts` trừ khi sửa lỗi cấu trúc.
- **Đồng bộ với Web App**: Các thay đổi về schema/RPC Supabase cần được cập nhật qua migration idempotent tại kho [VAHAMarket](https://github.com/NTCHuy/VAHAMarket) và tương thích ngược trên ứng dụng di động.
- **Bí mật hệ thống và ký số Android**: Tuyệt đối không commit `.env`, `android/keystore.properties`, `*.keystore`, `*.jks`, `google-services.json`, mật khẩu ký số hay khóa riêng tư lên Git.

## Giấy phép đóng góp

Bằng việc gửi Pull Request tới kho mã nguồn này, bạn đồng ý rằng mã nguồn đóng góp của mình sẽ được phát hành theo giấy phép **GNU Affero General Public License v3.0 (AGPL-3.0)** tại tệp [LICENSE](./LICENSE).

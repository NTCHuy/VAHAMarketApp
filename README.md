# VAHA Market Android App

Ứng dụng Android chính thức của **VAHA Market** — sàn trung gian đồ âm thanh **0% phí**, phi lợi nhuận, minh bạch dành cho *Hội người Việt nghiện tai nghe*.

- **Phiên bản Web App**: https://vahamarket.vercel.app
- **Kho mã nguồn Web App & Backend Supabase**: https://github.com/NTCHuy/VAHAMarket
- **Tải bản cài đặt APK mới nhất**: https://github.com/NTCHuy/VAHAMarketApp/releases
- **Giấy phép**: [GNU Affero General Public License v3.0 (AGPL-3.0)](./LICENSE)

## Tính năng chính trên Android

- **Điều hướng gốc cho di động**: Thanh tab dưới cùng 5 mục (Khám phá, Nhắn tin, Đăng bán, Đơn hàng, Tôi), tự ẩn khi mở bàn phím ảo và hỗ trợ nút/cử chỉ Back Android (đóng hộp thoại, quay lại, bấm 2 lần để thoát ở trang chủ).
- **Hệ thống thông báo Android gốc**:
  - Hỗ trợ quyền `POST_NOTIFICATIONS` (Android 13+) với 3 kênh thông báo riêng: **Đơn hàng & Giao dịch**, **Tin nhắn & Trả giá**, **Tin đăng & Săn kèo**.
  - Nhận thông báo trực tiếp trên thanh trạng thái Android kèm rung phản hồi và chạm để mở thẳng trang đơn hàng, hội thoại hoặc tin đăng liên quan.
  - Tự động đồng bộ bù thông báo chưa đọc khi mở lại ứng dụng từ nền và hỗ trợ nút gửi thông báo thử trong mục **Tôi** / **Thông báo**.
- **Đăng nhập Google mượt qua Chrome Custom Tabs**: Chuyển hướng về ứng dụng thông qua deep link `vn.vahamarket.app://auth-callback`, đồng bộ phiên trực tiếp với cùng hạ tầng Supabase của bản Web.
- **Trải nghiệm Native**: Rung phản hồi (`@capacitor/haptics`), chia sẻ tin đăng qua trình chia sẻ hệ thống (`@capacitor/share`), đồng bộ màu thanh trạng thái theo Light/Dark Mode (`@capacitor/status-bar`), và mở trực tiếp liên kết `https://vahamarket.vercel.app/listing/...` trong ứng dụng.
- **Đầy đủ nghiệp vụ sàn trung gian 0% phí**: Duyệt tin, trả giá trong chat, thanh toán VietQR qua tài khoản giữ tiền trung gian, theo dõi vận chuyển, đối chiếu khiếu nại, đánh giá sau giao dịch và bảng quản trị cho Admin.

## Công nghệ sử dụng

- **Giao diện**: React 18, TypeScript, Vite 5, Tailwind CSS 3, React Router 7, Lucide Icons
- **Vỏ ứng dụng Android**: Capacitor 6 (`@capacitor/android`, `@capacitor/app`, `@capacitor/browser`, `@capacitor/haptics`, `@capacitor/keyboard`, `@capacitor/local-notifications`, `@capacitor/share`, `@capacitor/splash-screen`, `@capacitor/status-bar`)
- **Backend & Dữ liệu**: Dùng chung Supabase (Auth, PostgreSQL + RLS/RPC, Realtime) và Cloudinary với kho [VAHAMarket](https://github.com/NTCHuy/VAHAMarket)

## Yêu cầu môi trường phát triển

- **Node.js**: 20 trở lên (khuyến nghị Node 22 LTS)
- **JDK**: 17 (để biên dịch Gradle / Android)
- **Android SDK / Android Studio**: Android API 34+ (đặt `ANDROID_HOME` hoặc `android/local.properties`)

## Cài đặt và chạy cục bộ

### 1. Cài đặt phụ thuộc và cấu hình biến môi trường

```bash
git clone https://github.com/NTCHuy/VAHAMarketApp.git
cd VAHAMarketApp
npm install
cp .env.example .env
```

Điền các biến công khai vào `.env` (chỉ sử dụng `VITE_SUPABASE_PUBLISHABLE_KEY`, tuyệt đối không đặt khóa bí mật `sb_secret_...` hay `service_role`):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_CLOUDINARY_CLOUD_NAME`
- `VITE_CLOUDINARY_UPLOAD_PRESET`
- `VITE_ESCROW_ACCOUNT_NAME`
- Các biến tài khoản ủng hộ duy trì sàn (`VITE_SUPPORT_*`)

### 2. Cấu hình Redirect URL trên Supabase (bắt buộc cho đăng nhập Google)

Trong **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**, thêm:

```text
vn.vahamarket.app://auth-callback
```

### 3. Chạy thử trên trình duyệt web

```bash
npm run dev
```

### 4. Kiểm tra kiểu TypeScript, build và đồng bộ sang Android

```bash
npm run lint
npm run build
npx cap sync android
```

## Biên dịch tệp APK Android

### Bản Debug (không cần keystore)

```bash
npm run android:debug
```

Tệp xuất ra tại: `android/app/build/outputs/apk/debug/app-debug.apk`.

### Bản Release (có ký số)

1. Tạo tệp keystore (chỉ làm một lần và lưu giữ bản sao lưu cẩn thận, không bao giờ commit lên Git):
   ```bash
   keytool -genkey -v -keystore android/app/vaha-beta.keystore -alias vaha-beta -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Cấu hình thông tin ký theo một trong hai cách:
   - Sao chép [android/keystore.properties.example](./android/keystore.properties.example) thành `android/keystore.properties` (tệp này đã nằm trong `.gitignore`) và điền mật khẩu.
   - Hoặc truyền qua biến môi trường: `VAHA_KEYSTORE_FILE`, `VAHA_KEYSTORE_PASSWORD`, `VAHA_KEY_ALIAS`, `VAHA_KEY_PASSWORD`.
3. Chạy lệnh build:
   ```bash
   npm run android:release
   ```

Tệp xuất ra tại: `android/app/build/outputs/apk/release/app-release.apk`.

> **Ghi chú về thông báo nền khi ứng dụng bị tắt hoàn toàn (FCM)**:
> Mặc định ứng dụng dùng `@capacitor/local-notifications` kết hợp Supabase Realtime và tự đồng bộ khi mở lại ứng dụng mà không cần cấu hình Firebase. Nếu muốn nhận push ngay cả khi hệ điều hành đã giải phóng hoàn toàn tiến trình ứng dụng, cần bổ sung tệp `android/app/google-services.json` (đã được `.gitignore`) và triển khai gửi FCM v1 ở backend Supabase.

## Cấu trúc thư mục

```text
.
├── android/                  # Dự án Android (Gradle, AndroidManifest, tài nguyên gốc)
├── public/                   # Tài nguyên tĩnh (logo, manifest)
├── src/
│   ├── components/           # Thành phần dùng chung (Navbar, MobileBottomNav, NativeAppBridge, NotificationBell...)
│   ├── constants/            # Cấu hình ngân hàng, danh mục, liên kết cộng đồng
│   ├── context/              # AuthContext, ChatContext, NotificationContext, SavedListingsContext, ThemeContext
│   ├── hooks/                # Custom React hooks
│   ├── lib/                  # Supabase client, mobileNotifications, native bridge, admin/order/chat RPCs
│   ├── pages/                # Các màn hình chính và bảng quản trị (admin/*)
│   └── types/                # Định nghĩa kiểu TypeScript dùng chung với Supabase
├── capacitor.config.ts       # Cấu hình Capacitor (appId, SplashScreen, StatusBar, LocalNotifications)
└── .github/                  # GitHub Actions CI, Dependabot, mẫu Issue & Pull Request
```

## Tài liệu liên quan

- [CHANGELOG.md](./CHANGELOG.md) — Lịch sử các phiên bản phát hành
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Hướng dẫn đóng góp mã nguồn
- [SECURITY.md](./SECURITY.md) — Chính sách báo cáo lỗ hổng bảo mật
- [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) — Quy tắc ứng xử cộng đồng
- [LICENSE](./LICENSE) — Giấy phép mã nguồn mở AGPL-3.0

## Giấy phép

Dự án được phát hành theo giấy phép **GNU Affero General Public License v3.0 (AGPL-3.0)**. Xem chi tiết tại tệp [LICENSE](./LICENSE).

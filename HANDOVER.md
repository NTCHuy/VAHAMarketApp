# HANDOVER — VAHA Market Android App (`vaha-market-app`)

> Tài liệu bàn giao ngữ cảnh dự án để tiếp tục làm việc trên model AI / phiên làm việc khác.
> Cập nhật gần nhất: **2026-12-05**.

---

## 1. Tổng quan & Quy tắc cứng

- **Dự án**: Ứng dụng Android cho **VAHA Market** (sàn trung gian đồ âm thanh 0% phí của cộng đồng), xây dựng bằng **Capacitor 6** bọc trên ứng dụng **React 18 + Vite 5 + TypeScript + Tailwind CSS + Supabase**, tối ưu giao diện và trải nghiệm gốc cho điện thoại.
- **Thư mục dự án App (được phép chỉnh sửa)**: `/home/huynguyen/Downloads/vaha-market-app`
- **Thư mục Website gốc (CHỈ ĐỌC — KHÔNG ĐƯỢC CHỈNH SỬA)**: `/home/huynguyen/Downloads/vaha-market`
- **GitHub Repository**: `NTCHuy/VAHAMarketApp` (remote SSH hiện tại: `git@github.com:NTCHuy/vahamarketapp.git`)
- **Android Application ID**: `vn.vahamarket.app`
- **Custom URL Scheme**: `vn.vahamarket.app://` (OAuth callback: `vn.vahamarket.app://auth-callback`)
- **Public Web Origin** (dùng khi chia sẻ link): `https://vahamarket.vercel.app`

---

## 2. Trạng thái Git & Phiên bản hiện tại

- **Commit đã push lên `origin/main`**: `da93127` (tag `v0.0.1-beta`) — bản phát hành đầu tiên `0.0.1-beta`.
- **APK đã build sẵn**: `releases/vaha-market-beta-0.0.1.apk` (4.4 MB, đã ký v1/v2).
- **Trạng thái Working Tree hiện tại (CHƯA COMMIT — đang chuẩn bị cho `0.0.2-beta`)**:
  - Đã nâng phiên bản lên **`0.0.2-beta`** (`versionCode 2`, `versionName "0.0.2-beta"` trong `package.json` và `android/app/build.gradle`).
  - **19 file đã sửa + 8 file/thư mục mới** (xem chi tiết trong `CHANGELOG.md`):
    1. **Hệ thống thông báo Android gốc (`@capacitor/local-notifications`)**:
       - File mới: `src/lib/mobileNotifications.ts`, `android/app/src/main/res/drawable/ic_stat_vaha.xml`.
       - Cập nhật: `src/context/NotificationContext.tsx`, `src/components/NotificationBell.tsx`, `src/components/NotificationHint.tsx`, `src/pages/Notifications.tsx`, `src/pages/MobileAccountHub.tsx`, `src/components/Layout.tsx`, `android/app/src/main/AndroidManifest.xml`, `capacitor.config.ts`.
       - Tạo 3 kênh thông báo Android: `vaha_orders` (Đơn hàng & Giao dịch), `vaha_chat` (Tin nhắn & Trả giá), `vaha_general` (Tin đăng & Săn kèo); hỗ trợ bấm thông báo mở đúng màn hình, sync bù khi quay lại app, rung phản hồi, nút gửi thử thông báo.
    2. **Cải thiện Admin Members Panel**:
       - Cập nhật: `src/pages/admin/MembersTab.tsx`, `src/pages/admin/MemberDetailModal.tsx`, `src/types/index.ts`.
       - Tách bạch giao dịch thành công (`COMPLETED` / `PAID_OUT`) với đơn đang xử lý và lịch sử không thành công.
       - *Lưu ý backend*: Có tham chiếu migration `022_admin_member_order_stats.sql` bên dự án web/Supabase.
    3. **Chuẩn hóa ký release & tài liệu GitHub**:
       - Đã bỏ mật khẩu keystore mặc định khỏi `android/app/build.gradle`, chuyển sang đọc từ `android/keystore.properties` (đã gitignore) hoặc biến môi trường (`VAHA_KEYSTORE_FILE`, `VAHA_KEYSTORE_PASSWORD`, `VAHA_KEY_ALIAS`, `VAHA_KEY_PASSWORD`).
       - Thêm mẫu `android/keystore.properties.example`, `CHANGELOG.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `.github/workflows/ci.yml`, `.github/dependabot.yml`, template Issue/PR.
  - **Chưa build lại file APK `0.0.2-beta`** và **chưa commit/push `0.0.2-beta`**.

---

## 3. Kiến trúc & Các file trọng yếu

### Cầu nối Native Android
- `capacitor.config.ts`: Cấu hình appId `vn.vahamarket.app`, `androidScheme: 'https'`, `hostname: 'app.vahamarket.vn'`, `SplashScreen`, `StatusBar`, `Keyboard`, `LocalNotifications`.
- `src/lib/native.ts`: Wrapper an toàn cho Capacitor (`isNativeApp`, `APP_VERSION`, `APP_BUILD_LABEL`, `AUTH_CALLBACK_URL`, `PUBLIC_WEB_ORIGIN`, Haptics, StatusBar sync, SplashScreen, Chrome Custom Tabs `Browser.open`, Native `Share`).
- `src/lib/auth.ts`: Google OAuth trên Android mở **Chrome Custom Tabs** (`skipBrowserRedirect: true`, `redirectTo: 'vn.vahamarket.app://auth-callback'`) và đổi PKCE code qua `handleNativeAuthCallbackUrl`.
- `src/lib/mobileNotifications.ts`: Quản lý quyền `POST_NOTIFICATIONS`, tạo 3 Android Notification Channels, hiển thị Local Notifications và điều hướng khi người dùng chạm vào thông báo.
- `src/components/NativeAppBridge.tsx`: Lắng nghe `appUrlOpen` (OAuth callback + deep link `https://vahamarket.vercel.app/listing/*` & `vn.vahamarket.app://*`), nút Back Android (đóng dialog → quay lại → bấm 2 lần ở trang chủ để thoát), theo dõi bàn phím ảo (`data-keyboard-open="true"` để ẩn bottom nav), ẩn SplashScreen.
- `src/lib/pwa.ts` & `src/lib/push.ts`: Tự động vô hiệu hóa Service Worker web và Web Push khi chạy trong Capacitor native (`isNativeApp()`).

### Tối ưu UI/UX cho điện thoại
- `src/index.css`: Safe-area utilities (`.pt-safe`, `.pb-safe`), `overscroll-behavior-y: contain`, `touch-action: manipulation`, `.hide-on-keyboard`, kích thước input/button thân thiện cảm ứng.
- `src/components/MobileBottomNav.tsx`: Thanh 5 tab cố định dưới cùng (`Khám phá`, `Hộp thư`, `+ Đăng bán`, `Đơn hàng`, `Tôi`), tự ẩn ở `/listing/*`, `/messages/:id`, `/sell*`, và khi mở bàn phím.
- `src/pages/MobileAccountHub.tsx`: Trang `/me` tập trung tài khoản, lối tắt, chuyển Sáng/Tối/Hệ thống, cài đặt thông báo điện thoại, liên kết cộng đồng và thông tin phiên bản.
- `src/components/Navbar.tsx` & `src/components/Layout.tsx`: App Bar ngữ cảnh (nút quay lại + tiêu đề trên trang con), ẩn footer desktop trên `< lg`, padding tương thích safe-area và chế độ chat toàn màn hình.
- `src/pages/Home.tsx`: Pull-to-Refresh, lưới 2 cột gọn trên phone, bộ lọc nâng cao dạng Bottom Sheet.
- `src/pages/ListingDetail.tsx`: Vuốt ngang chuyển ảnh (kể cả trong Lightbox), chia sẻ native ra link public `https://vahamarket.vercel.app/listing/:id`, thanh mua/nhắn cố định vùng ngón cái.
- `src/pages/Messages.tsx`: Khung chat toàn màn hình `100dvh` trên mobile, khung nhập bám sát bàn phím.

### Dự án Android Native (`android/`)
- `android/variables.gradle`: `minSdkVersion = 22`, `compileSdkVersion = 34`, `targetSdkVersion = 34`.
- `android/app/src/main/AndroidManifest.xml`: `windowSoftInputMode="adjustResize"`, intent-filter cho `vn.vahamarket.app://` và `https://vahamarket.vercel.app/listing`, quyền `INTERNET`, `ACCESS_NETWORK_STATE`, `CAMERA`, `READ_MEDIA_IMAGES`, `READ_EXTERNAL_STORAGE` (maxSdk 32), `POST_NOTIFICATIONS`, `VIBRATE`.
- Icon & Splash: Adaptive Vector Icon (`drawable-v24/ic_launcher_foreground.xml`, nền `#090D16`) + bộ PNG mipmap và splash screen đã sinh từ `public/logo.png`.

---

## 4. Môi trường & Toolchain trên máy cục bộ

Máy Linux (`x86_64`) đã cài sẵn toàn bộ công cụ ở không gian người dùng (không cần `sudo`):

- **Node / npm**: `v18.19.1` / `9.2.0` (chú ý: giữ **Capacitor 6** vì Capacitor 7 yêu cầu Node >= 20; các cảnh báo `EBADENGINE` từ `react-router-dom`/`@supabase/supabase-js` không chặn build).
- **JDK 17 (Temurin)**: `/home/huynguyen/.local/jdk-17`
- **Android SDK (API 34, build-tools 34.0.0, platform-tools)**: `/home/huynguyen/Android/Sdk`
- **File cục bộ nhạy cảm (ĐÃ GITIGNORE — KHÔNG ĐƯỢC COMMIT)**:
  - `.env` (chứa `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, Cloudinary, Escrow/Support info)
  - `android/app/vaha-beta.keystore` (keystore ký bản beta — giữ nguyên để người dùng cài đè nâng cấp được)
  - `android/keystore.properties` (chứa đường dẫn/mật khẩu keystore dùng cho `assembleRelease`)
  - `android/local.properties` (`sdk.dir=/home/huynguyen/Android/Sdk`)

### Lệnh build & kiểm tra nhanh

```bash
cd /home/huynguyen/Downloads/vaha-market-app

# 1. Kiểm tra TypeScript & build web bundle
npm run build

# 2. Đồng bộ sang Android
npx cap sync android

# 3. Build Release APK đã ký
export JAVA_HOME="$HOME/.local/jdk-17"
export ANDROID_HOME="$HOME/Android/Sdk"
cd android && ./gradlew assembleRelease

# 4. Copy & kiểm tra chữ ký + metadata APK
cd /home/huynguyen/Downloads/vaha-market-app
cp android/app/build/outputs/apk/release/app-release.apk releases/vaha-market-beta-0.0.2.apk
PATH="$HOME/.local/jdk-17/bin:$PATH" "$HOME/Android/Sdk/build-tools/34.0.0/apksigner" verify --verbose releases/vaha-market-beta-0.0.2.apk
"$HOME/Android/Sdk/build-tools/34.0.0/aapt2" dump badging releases/vaha-market-beta-0.0.2.apk | head -n 20
```

---

## 5. Lưu ý quan trọng & Việc cần làm tiếp

1. **Supabase Redirect URL**: Đảm bảo `vn.vahamarket.app://auth-callback` đã được thêm vào **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs** để đăng nhập Google qua Chrome Custom Tabs quay lại app thành công.
2. **Hoàn tất phát hành `0.0.2-beta`**:
   - Chạy `npm run build && npx cap sync android` và build `releases/vaha-market-beta-0.0.2.apk`.
   - Kiểm tra `git status` để chắc chắn không commit nhầm `.env`, `android/keystore.properties`, `android/app/vaha-beta.keystore`, `releases/*.apk` (và cân nhắc xóa hoặc gitignore `HANDOVER.md` trước khi push nếu không muốn đưa lên repo công khai).
   - Commit các thay đổi `0.0.2-beta`, push `main`, tạo tag `v0.0.2-beta` và đăng tải `vaha-market-beta-0.0.2.apk` lên GitHub Releases.
3. **Thông báo đẩy khi đóng hẳn app (tương lai)**: Bản `0.0.2-beta` hiện dùng `@capacitor/local-notifications` (kích hoạt khi app mở hoặc vừa quay lại từ nền). Nếu sau này muốn nhận push khi đã tắt hẳn app, cần tích hợp thêm Firebase Cloud Messaging (`@capacitor/push-notifications` + `google-services.json` + Edge Function gửi FCM).

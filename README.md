# VAHA Market Android App — Beta 0.0.1

Phiên bản ứng dụng Android (`vn.vahamarket.app`, `0.0.1-beta`, `versionCode 1`) phát triển độc lập dựa trên dự án website `vaha-market` (không chỉnh sửa mã nguồn website gốc), tối ưu trải nghiệm cho điện thoại.

## File cài đặt APK

- Bản cài đặt chính (Release, đã ký beta): `releases/vaha-market-beta-0.0.1.apk`

## Tính năng tối ưu cho điện thoại (Beta 0.0.1)

- **Thanh điều hướng dưới cùng (Bottom Tab Bar)**: 5 tab (`Khám phá`, `Hộp thư`, `+ Đăng bán`, `Đơn hàng`, `Tôi`), tự ẩn khi mở bàn phím, vào chi tiết sản phẩm hoặc khung chat.
- **App Bar ngữ cảnh**: Tự động hiện nút quay lại + tiêu đề trang trên màn hình con, hỗ trợ Safe Area (`viewport-fit=cover`) cho tai thỏ / đục lỗ / thanh điều hướng cử chỉ.
- **Kéo để làm mới (Pull-to-Refresh)** trên trang Khám phá, lưới sản phẩm 2 cột gọn gàng và bộ lọc dạng Bottom Sheet trên điện thoại.
- **Chi tiết sản phẩm**: Vuốt ngang để chuyển ảnh (kể cả trong Lightbox), nút chia sẻ native Android (Zalo, Messenger, Facebook...), thanh đặt mua/nhắn tin cố định trong vùng ngón cái.
- **Trò chuyện & Trả giá**: Chế độ toàn màn hình trên điện thoại (`100dvh`), khung nhập bám sát bàn phím.
- **Tích hợp gốc Android**:
  - Đồng bộ màu & biểu tượng thanh trạng thái (Status Bar) theo chế độ Sáng/Tối.
  - Rung phản hồi nhẹ (Haptics) khi chuyển tab, lưu tin, sao chép STK/mã chuyển khoản.
  - Nút Back Android thông minh: đóng modal trước → quay lại trang trước → bấm 2 lần ở trang chủ để thoát.
  - Đăng nhập Google mở qua **Chrome Custom Tabs** và quay lại app qua custom scheme `vn.vahamarket.app://auth-callback`.

## Cấu hình một lần trên Supabase để đăng nhập Google trong APK

Vì Google chặn đăng nhập OAuth bên trong WebView nhúng, app mở Chrome Custom Tabs và chuyển hướng về `vn.vahamarket.app://auth-callback`.

Hãy vào **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs** và thêm dòng sau:

```text
vn.vahamarket.app://auth-callback
```

## Hướng dẫn build lại APK

```bash
# 1. Build web bundle & đồng bộ vào dự án Android
npm run cap:sync

# 2. Build APK Release (đã ký bằng beta keystore)
export JAVA_HOME="$HOME/.local/jdk-17"
export ANDROID_HOME="$HOME/Android/Sdk"
cd android && ./gradlew assembleRelease
```

APK đầu ra nằm tại `android/app/build/outputs/apk/release/app-release.apk`.

# Chính sách bảo mật (Security Policy)

Cảm ơn bạn đã góp phần giữ an toàn cho cộng đồng **VAHA Market** và người dùng ứng dụng Android.

## Phiên bản được hỗ trợ

| Phiên bản | Trạng thái |
| --- | --- |
| `0.0.2-beta` | Đang hỗ trợ vá lỗi bảo mật |
| `< 0.0.2-beta` | Khuyến nghị nâng cấp lên bản mới nhất |

## Cách báo cáo lỗ hổng bảo mật

**Vui lòng KHÔNG mở GitHub Issue công khai cho các vấn đề bảo mật.**

Hãy gửi báo cáo riêng tư thông qua tính năng **Private Vulnerability Reporting** trên GitHub:

- Truy cập: https://github.com/NTCHuy/VAHAMarketApp/security/advisories/new

Nếu lỗ hổng liên quan tới cơ sở dữ liệu Supabase, RLS, RPC hoặc Edge Function dùng chung, bạn cũng có thể gửi tại:

- https://github.com/NTCHuy/VAHAMarket/security/advisories/new

Khi báo cáo, vui lòng cung cấp:
- Mô tả ngắn gọn loại lỗ hổng và thành phần bị ảnh hưởng (deep link, OAuth callback, quyền Android, lưu trữ cục bộ, WebView hoặc API liên quan).
- Phiên bản ứng dụng, phiên bản Android và các bước tái hiện chi tiết.
- Mức độ ảnh hưởng dự kiến và đề xuất hướng khắc phục (nếu có).

## Thời gian phản hồi dự kiến

- Xác nhận đã tiếp nhận báo cáo: trong vòng **48 giờ**.
- Đánh giá mức độ nghiêm trọng và trao đổi bản vá: ưu tiên xử lý sớm nhất với các lỗi liên quan đến chiếm quyền tài khoản, rò rỉ phiên đăng nhập, đánh cắp đường dẫn deep link hoặc lộ dữ liệu người dùng.

## Nguyên tắc bảo mật khi tự biên dịch (Self-build)

1. **Không** đưa khóa bí mật (`SB_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, mật khẩu keystore) vào tệp `.env`, mã nguồn hay `android/app/build.gradle`.
2. **Không** commit tệp `*.keystore`, `*.jks`, `android/keystore.properties` hay `android/app/google-services.json` lên kho Git công khai.
3. Giữ nguyên `android:usesCleartextTraffic="false"` trong `AndroidManifest.xml` và `webContentsDebuggingEnabled: false` trong `capacitor.config.ts` đối với bản phát hành.
4. Chỉ tải và phân phối tệp APK đã ký từ trang [Releases chính thức](https://github.com/NTCHuy/VAHAMarketApp/releases).

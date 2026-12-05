import { Link, Outlet, useLocation } from 'react-router-dom';
import { ExternalLink, Heart } from 'lucide-react';
import { BRAND_NAME, DISCORD_SERVER_URL, GROUP_URL } from '@/constants/links';
import { useAuth } from '@/context/AuthContext';
import { APP_BUILD_LABEL, openExternalUrl } from '@/lib/native';
import BannedScreen from './BannedScreen';
import ErrorBoundary from './ErrorBoundary';
import MobileBottomNav, { shouldHideBottomNav } from './MobileBottomNav';
import Navbar from './Navbar';

export default function Layout() {
  const location = useLocation();
  const { isBanned, deviceBanned, isAdmin } = useAuth();
  const blocked = (isBanned || deviceBanned) && !isAdmin && location.pathname !== '/terms';
  const hideBottomNav = shouldHideBottomNav(location.pathname);
  const isMobileChatThread = /^\/messages\/[^/]+/.test(location.pathname);

  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-hidden">
      <Navbar />
      <main
        className={`mx-auto w-full max-w-6xl flex-1 min-w-0 ${
          isMobileChatThread
            ? 'px-0 py-0 lg:px-6 lg:py-8'
            : hideBottomNav
              ? 'px-3 py-4 pb-safe sm:px-6 sm:py-8'
              : 'px-3 py-4 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-8 lg:pb-10'
        }`}
      >
        <ErrorBoundary variant="inline" resetKey={location.pathname}>
          {blocked ? <BannedScreen /> : <Outlet />}
        </ErrorBoundary>
      </main>

      {/* Thanh điều hướng dưới cùng tối ưu cho điện thoại */}
      <MobileBottomNav />

      {/* Footer chỉ hiển thị trên màn hình lớn; trên mobile các liên kết nằm gọn trong tab Tôi (/me) */}
      <footer className="hidden border-t border-black/[0.06] bg-[#F5F5F7] dark:border-white/[0.08] dark:bg-[#161617] lg:block">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid gap-8 text-sm sm:grid-cols-3">
            <div className="min-w-0 space-y-2">
              <div className="flex items-center gap-2">
                <img src="/logo.png" alt="" className="h-6 w-6 rounded-lg object-cover" />
                <p className="font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {BRAND_NAME} · {APP_BUILD_LABEL}
                </p>
              </div>
              <p className="text-xs leading-relaxed text-[#6E6E73] dark:text-[#86868B]">
                Sàn trung gian đồ âm thanh 0% phí của Hội người Việt nghiện tai nghe. Phi lợi nhuận, minh bạch.
              </p>
            </div>

            <div className="min-w-0 space-y-2">
              <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                Thông tin
              </p>
              <ul className="space-y-1.5 text-xs text-[#6E6E73] dark:text-[#86868B]">
                <li>
                  <Link to="/transparency" className="transition-colors hover:text-[#1D1D1F] hover:underline dark:hover:text-[#F5F5F7]">
                    Minh bạch dòng tiền
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="transition-colors hover:text-[#1D1D1F] hover:underline dark:hover:text-[#F5F5F7]">
                    Điều khoản sử dụng
                  </Link>
                </li>
                <li>
                  <Link
                    to="/support"
                    className="inline-flex items-center gap-1 font-medium text-[#0071E3] hover:underline dark:text-[#2997FF]"
                  >
                    <Heart size={12} strokeWidth={2} className="shrink-0" /> Ủng hộ sàn
                  </Link>
                </li>
              </ul>
            </div>

            <div className="min-w-0 space-y-2">
              <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                Cộng đồng &amp; Hỗ trợ
              </p>
              <ul className="space-y-1.5 text-xs text-[#6E6E73] dark:text-[#86868B]">
                <li>
                  <button
                    type="button"
                    onClick={() => void openExternalUrl(GROUP_URL)}
                    className="inline-flex items-center gap-1 transition-colors hover:text-[#1D1D1F] hover:underline dark:hover:text-[#F5F5F7]"
                  >
                    Nhóm Facebook cộng đồng <ExternalLink size={12} strokeWidth={1.75} className="shrink-0" />
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => void openExternalUrl(DISCORD_SERVER_URL)}
                    className="inline-flex items-center gap-1 transition-colors hover:text-[#1D1D1F] hover:underline dark:hover:text-[#F5F5F7]"
                  >
                    Discord hỗ trợ <ExternalLink size={12} strokeWidth={1.75} className="shrink-0" />
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-5 text-xs text-[#6E6E73] dark:border-white/[0.08] dark:text-[#86868B]">
            <span>© {new Date().getFullYear()} {BRAND_NAME} · Của cộng đồng, vì cộng đồng.</span>
            <button
              type="button"
              onClick={() => void openExternalUrl('https://github.com/NTCHuy/VAHAMarketApp')}
              className="inline-flex items-center gap-1 transition-colors hover:text-[#1D1D1F] hover:underline dark:hover:text-[#F5F5F7]"
            >
              Mã nguồn mở (AGPL-3.0) <ExternalLink size={12} strokeWidth={1.75} className="shrink-0" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

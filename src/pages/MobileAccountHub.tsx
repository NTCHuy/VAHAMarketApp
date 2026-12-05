import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  BellOff,
  BellRing,
  Bookmark,
  ChevronRight,
  ExternalLink,
  FileText,
  Heart,
  Info,
  Loader2,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Store,
  Sun,
  Tag,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationContext';
import { useSavedListings } from '@/context/SavedListingsContext';
import { useTheme, type ThemeMode } from '@/context/ThemeContext';
import { BRAND_NAME, DISCORD_SERVER_URL, GROUP_URL } from '@/constants/links';
import { APP_BUILD_LABEL, APP_VERSION, hapticSelection, openExternalUrl } from '@/lib/native';
import { Avatar } from '@/components/ui';
import { RatingSummaryBadge } from '@/components/StarRating';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const THEME_OPTIONS: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Sáng', icon: Sun },
  { id: 'dark', label: 'Tối', icon: Moon },
  { id: 'system', label: 'Hệ thống', icon: Monitor },
];

export default function MobileAccountHub() {
  useDocumentTitle('Tài khoản & Tiện ích');
  const navigate = useNavigate();
  const { user, profile, isAdmin, loading, signIn, signOut } = useAuth();
  const {
    isNativeMobile,
    browserSupported,
    browserEnabled,
    permission,
    pushBusy,
    toggleBrowserNotifications,
    sendTestNotification,
    dbUnreadCount,
  } = useNotifications();
  const { savedCount, priceDropCount } = useSavedListings();
  const { theme, setTheme } = useTheme();
  const [signingIn, setSigningIn] = useState(false);

  const displayName = profile?.display_name ?? user?.email ?? 'Thành viên VAHA';

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signIn();
    } catch {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Thẻ tài khoản */}
      {loading ? (
        <div className="card flex items-center gap-3.5 p-4">
          <div className="h-14 w-14 animate-pulse rounded-full bg-black/[0.06] dark:bg-white/[0.10]" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-36 animate-pulse rounded bg-black/[0.06] dark:bg-white/[0.10]" />
            <div className="h-3 w-48 animate-pulse rounded bg-black/[0.06] dark:bg-white/[0.10]" />
          </div>
        </div>
      ) : user ? (
        <Link
          to={`/u/${user.id}`}
          className="card flex items-center gap-3.5 p-4 transition-transform active:scale-[0.99]"
        >
          <Avatar name={displayName} url={profile?.avatar_url ?? null} size={52} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
              {displayName}
            </p>
            <p className="truncate text-xs text-[#6E6E73] dark:text-[#86868B]">{user.email}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#6E6E73] dark:text-[#86868B]">
              <span>Đã bán {profile?.sold_count ?? 0}</span>
              <span>·</span>
              <span>Đã mua {profile?.bought_count ?? 0}</span>
              <RatingSummaryBadge
                avg={profile?.seller_rating_avg}
                count={profile?.seller_rating_count}
                compact
              />
            </div>
          </div>
          <ChevronRight size={18} className="shrink-0 text-[#86868B]" />
        </Link>
      ) : (
        <div className="card space-y-3 p-5 text-center">
          <img src="/logo.png" alt="VAHA Market" className="mx-auto h-14 w-14 rounded-2xl object-cover shadow-sm" />
          <div className="space-y-1">
            <h1 className="text-base font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Chào mừng đến với {BRAND_NAME}
            </h1>
            <p className="text-xs leading-relaxed text-[#6E6E73] dark:text-[#86868B]">
              Đăng nhập Google để đăng bán, nhắn tin trả giá và mua hàng bảo lãnh 0% phí.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignIn}
            disabled={signingIn}
            className="btn-primary w-full py-2.5 text-sm font-semibold"
          >
            <LogIn size={16} strokeWidth={1.9} />
            {signingIn ? 'Đang mở trang đăng nhập...' : 'Đăng nhập bằng Google'}
          </button>
        </div>
      )}

      {/* Lối tắt nhanh khi đã đăng nhập */}
      {user && (
        <div className="grid grid-cols-2 gap-2.5">
          <Link
            to="/saved"
            className="card flex items-center gap-3 p-3.5 transition-transform active:scale-[0.98]"
          >
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0071E3]/10 text-[#0071E3] dark:bg-[#2997FF]/15 dark:text-[#2997FF]">
              <Bookmark size={17} strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">Tin đã lưu</p>
              <p className="truncate text-[11px] tabular-nums text-[#6E6E73] dark:text-[#86868B]">
                {savedCount} tin{priceDropCount > 0 ? ` · ${priceDropCount} giảm giá` : ''}
              </p>
            </div>
          </Link>

          <Link
            to="/my-listings"
            className="card flex items-center gap-3 p-3.5 transition-transform active:scale-[0.98]"
          >
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-400">
              <Tag size={17} strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">Tin của tôi</p>
              <p className="truncate text-[11px] text-[#6E6E73] dark:text-[#86868B]">Quản lý &amp; đẩy tin</p>
            </div>
          </Link>

          <Link
            to="/alerts"
            className="card flex items-center gap-3 p-3.5 transition-transform active:scale-[0.98]"
          >
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
              <Search size={17} strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">Săn kèo</p>
              <p className="truncate text-[11px] text-[#6E6E73] dark:text-[#86868B]">Từ khóa tự động</p>
            </div>
          </Link>

          <Link
            to="/notifications"
            className="card flex items-center gap-3 p-3.5 transition-transform active:scale-[0.98]"
          >
            <span className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-700 dark:bg-purple-400/15 dark:text-purple-300">
              <Bell size={17} strokeWidth={1.9} />
              {dbUnreadCount > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0071E3] px-1 text-[9px] font-bold text-white">
                  {dbUnreadCount > 99 ? '99+' : dbUnreadCount}
                </span>
              )}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">Thông báo</p>
              <p className="truncate text-[11px] text-[#6E6E73] dark:text-[#86868B]">
                {dbUnreadCount > 0 ? `${dbUnreadCount} chưa đọc` : 'Đã xem hết'}
              </p>
            </div>
          </Link>
        </div>
      )}

      {/* Giao diện Sáng / Tối / Hệ thống */}
      <section className="card space-y-2.5 p-4">
        <p className="text-xs font-semibold text-[#6E6E73] dark:text-[#86868B]">Giao diện hiển thị</p>
        <div className="grid grid-cols-3 gap-1.5 rounded-full bg-black/[0.05] p-1 dark:bg-white/[0.08]">
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  void hapticSelection();
                  setTheme(opt.id);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-medium transition-all ${
                  active
                    ? 'bg-white text-[#1D1D1F] shadow-sm dark:bg-[#2A2A2D] dark:text-[#F5F5F7]'
                    : 'text-[#6E6E73] dark:text-[#A1A1A6]'
                }`}
              >
                <Icon size={14} strokeWidth={1.85} />
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Thông báo trên thiết bị */}
      {browserSupported && (
        <section className="card space-y-2.5 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {isNativeMobile ? 'Thông báo trên điện thoại' : 'Thông báo trình duyệt'}
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#6E6E73] dark:text-[#86868B]">
                {browserEnabled
                  ? 'Đang bật cho đơn hàng, tin nhắn trả giá, duyệt tin và từ khóa săn kèo.'
                  : permission === 'denied'
                    ? isNativeMobile
                      ? 'Quyền thông báo đang bị tắt trong Cài đặt Android.'
                      : 'Trình duyệt đang chặn quyền thông báo.'
                    : 'Nhận thông báo tức thì khi có tin nhắn hoặc cập nhật đơn hàng.'}
              </p>
            </div>
            <button
              type="button"
              disabled={pushBusy}
              onClick={() => {
                void hapticSelection();
                void toggleBrowserNotifications();
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-60 ${
                browserEnabled
                  ? 'bg-[#0071E3] text-white dark:bg-[#2997FF] dark:text-[#000000]'
                  : 'bg-black/[0.06] text-[#1D1D1F] dark:bg-white/[0.10] dark:text-[#F5F5F7]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {pushBusy ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : browserEnabled ? (
                  <Bell size={13} />
                ) : (
                  <BellOff size={13} />
                )}
                {browserEnabled ? 'Đang bật' : 'Bật ngay'}
              </span>
            </button>
          </div>
          {isNativeMobile && browserEnabled && (
            <div className="flex items-center justify-between border-t border-black/[0.06] pt-2.5 dark:border-white/[0.08]">
              <span className="text-[11px] text-[#6E6E73] dark:text-[#86868B]">
                Kiểm tra hiển thị trên thanh trạng thái Android
              </span>
              <button
                type="button"
                disabled={pushBusy}
                onClick={() => {
                  void hapticSelection();
                  void sendTestNotification();
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0071E3] hover:underline dark:text-[#2997FF]"
              >
                <BellRing size={13} /> Gửi thử
              </button>
            </div>
          )}
        </section>
      )}

      {/* Quản lý tài khoản */}
      {user && (
        <section className="card divide-y divide-black/[0.06] overflow-hidden dark:divide-white/[0.08]">
          <Link
            to={`/u/${user.id}`}
            className="flex items-center justify-between px-4 py-3.5 text-sm text-[#1D1D1F] active:bg-black/[0.04] dark:text-[#F5F5F7] dark:active:bg-white/[0.05]"
          >
            <span className="flex items-center gap-3">
              <Store size={17} className="text-[#86868B]" /> Gian hàng cá nhân
            </span>
            <ChevronRight size={16} className="text-[#86868B]" />
          </Link>
          <Link
            to="/settings"
            className="flex items-center justify-between px-4 py-3.5 text-sm text-[#1D1D1F] active:bg-black/[0.04] dark:text-[#F5F5F7] dark:active:bg-white/[0.05]"
          >
            <span className="flex items-center gap-3">
              <Settings size={17} className="text-[#86868B]" /> Cài đặt tài khoản &amp; ngân hàng
            </span>
            <ChevronRight size={16} className="text-[#86868B]" />
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className="flex items-center justify-between px-4 py-3.5 text-sm font-medium text-[#0071E3] active:bg-black/[0.04] dark:text-[#2997FF] dark:active:bg-white/[0.05]"
            >
              <span className="flex items-center gap-3">
                <Shield size={17} /> Bảng quản trị sàn
              </span>
              <ChevronRight size={16} />
            </Link>
          )}
        </section>
      )}

      {/* Thông tin sàn & Cộng đồng */}
      <section className="card divide-y divide-black/[0.06] overflow-hidden dark:divide-white/[0.08]">
        <Link
          to="/transparency"
          className="flex items-center justify-between px-4 py-3.5 text-sm text-[#1D1D1F] active:bg-black/[0.04] dark:text-[#F5F5F7] dark:active:bg-white/[0.05]"
        >
          <span className="flex items-center gap-3">
            <ShieldCheck size={17} className="text-[#86868B]" /> Minh bạch dòng tiền
          </span>
          <ChevronRight size={16} className="text-[#86868B]" />
        </Link>
        <Link
          to="/support"
          className="flex items-center justify-between px-4 py-3.5 text-sm text-[#1D1D1F] active:bg-black/[0.04] dark:text-[#F5F5F7] dark:active:bg-white/[0.05]"
        >
          <span className="flex items-center gap-3">
            <Heart size={17} className="text-[#0071E3] dark:text-[#2997FF]" /> Ủng hộ duy trì sàn
          </span>
          <ChevronRight size={16} className="text-[#86868B]" />
        </Link>
        <Link
          to="/terms"
          className="flex items-center justify-between px-4 py-3.5 text-sm text-[#1D1D1F] active:bg-black/[0.04] dark:text-[#F5F5F7] dark:active:bg-white/[0.05]"
        >
          <span className="flex items-center gap-3">
            <FileText size={17} className="text-[#86868B]" /> Điều khoản sử dụng
          </span>
          <ChevronRight size={16} className="text-[#86868B]" />
        </Link>
        <button
          type="button"
          onClick={() => void openExternalUrl(GROUP_URL)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm text-[#1D1D1F] active:bg-black/[0.04] dark:text-[#F5F5F7] dark:active:bg-white/[0.05]"
        >
          <span className="flex items-center gap-3">
            <ExternalLink size={17} className="text-[#86868B]" /> Nhóm Facebook cộng đồng
          </span>
          <ChevronRight size={16} className="text-[#86868B]" />
        </button>
        <button
          type="button"
          onClick={() => void openExternalUrl(DISCORD_SERVER_URL)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm text-[#1D1D1F] active:bg-black/[0.04] dark:text-[#F5F5F7] dark:active:bg-white/[0.05]"
        >
          <span className="flex items-center gap-3">
            <ExternalLink size={17} className="text-[#86868B]" /> Discord hỗ trợ
          </span>
          <ChevronRight size={16} className="text-[#86868B]" />
        </button>
      </section>

      {/* Đăng xuất */}
      {user && (
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="btn-secondary w-full py-2.5 text-sm text-red-600 dark:text-red-400"
        >
          <LogOut size={16} strokeWidth={1.85} /> Đăng xuất
        </button>
      )}

      {/* Thông tin phiên bản ứng dụng */}
      <div className="flex items-center justify-between rounded-2xl border border-black/[0.05] px-4 py-3 text-xs text-[#6E6E73] dark:border-white/[0.06] dark:text-[#86868B]">
        <span className="inline-flex items-center gap-1.5">
          <Info size={13} /> {BRAND_NAME} Android
        </span>
        <span className="font-mono text-[11px] font-medium">
          {APP_BUILD_LABEL} ({APP_VERSION})
        </span>
      </div>
    </div>
  );
}

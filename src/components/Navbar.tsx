import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Bookmark,
  ChevronDown,
  Download,
  LogIn,
  LogOut,
  MessageSquare,
  Monitor,
  Moon,
  Plus,
  Search,
  Settings,
  Shield,
  Store,
  Sun,
  Tag,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useOrderAlerts } from '@/context/OrderAlertsContext';
import { useTheme, type ThemeMode } from '@/context/ThemeContext';
import { useNotifications } from '@/context/NotificationContext';
import { useSavedListings } from '@/context/SavedListingsContext';
import { useChat } from '@/context/ChatContext';
import { usePwaInstall } from '@/lib/pwa';
import { hapticSelection } from '@/lib/native';
import CountBadge from './CountBadge';
import NotificationBell from './NotificationBell';
import SellerTermsModal, { hasAcceptedSellerTerms } from './SellerTermsModal';
import { Avatar } from './ui';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors ${
    isActive
      ? 'bg-black/[0.06] text-[#1D1D1F] dark:bg-white/[0.10] dark:text-[#F5F5F7]'
      : 'text-[#6E6E73] hover:bg-black/[0.04] hover:text-[#1D1D1F] dark:text-[#86868B] dark:hover:bg-white/[0.06] dark:hover:text-[#F5F5F7]'
  }`;

const THEME_LABEL: Record<ThemeMode, string> = {
  light: 'Chế độ Sáng (chuyển sang Tối)',
  dark: 'Chế độ Tối (chuyển sang Hệ thống)',
  system: 'Theo hệ thống (chuyển sang Sáng)',
};

function getMobilePageTitle(pathname: string): string | null {
  if (pathname === '/' || pathname === '/messages' || pathname === '/orders' || pathname === '/me') {
    return null;
  }
  if (pathname.startsWith('/listing/')) return 'Chi tiết sản phẩm';
  if (/^\/messages\/[^/]+/.test(pathname)) return 'Trò chuyện';
  if (pathname.startsWith('/orders/')) return 'Chi tiết đơn hàng';
  if (pathname === '/sell' || pathname === '/create-listing') return 'Đăng bán';
  if (/^\/sell\/[^/]+\/edit/.test(pathname)) return 'Sửa tin đăng';
  if (pathname === '/my-listings') return 'Tin của tôi';
  if (pathname === '/saved') return 'Tin đã lưu';
  if (pathname === '/alerts') return 'Từ khóa săn kèo';
  if (pathname === '/notifications') return 'Thông báo';
  if (pathname === '/settings') return 'Cài đặt';
  if (pathname.startsWith('/u/')) return 'Gian hàng thành viên';
  if (pathname === '/transparency') return 'Minh bạch dòng tiền';
  if (pathname === '/support') return 'Ủng hộ sàn';
  if (pathname === '/terms') return 'Điều khoản sử dụng';
  if (pathname === '/admin') return 'Quản trị sàn';
  return 'VAHA Market';
}

function ThemeToggleButton({ className = '' }: { className?: string }) {
  const { theme, cycleTheme } = useTheme();
  const Icon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;
  return (
    <button
      type="button"
      onClick={() => {
        void hapticSelection();
        cycleTheme();
      }}
      title={THEME_LABEL[theme]}
      aria-label={THEME_LABEL[theme]}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#6E6E73] transition-colors hover:bg-black/[0.06] hover:text-[#1D1D1F] dark:text-[#A1A1A6] dark:hover:bg-white/[0.10] dark:hover:text-[#F5F5F7] ${className}`}
    >
      <Icon size={16} strokeWidth={1.75} />
    </button>
  );
}

export default function Navbar() {
  const { user, profile, isAdmin, isBanned, deviceBanned, loading, signIn, signOut } = useAuth();
  const blocked = (isBanned || deviceBanned) && !isAdmin;
  const alerts = useOrderAlerts();
  const { dbUnreadCount } = useNotifications();
  const { unreadCount: chatUnread } = useChat();
  const { savedCount, priceDropCount } = useSavedListings();
  const { canInstall, promptInstall } = usePwaInstall();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const mobileTitle = getMobilePageTitle(location.pathname);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const displayName = profile?.display_name ?? user?.email ?? 'Tài khoản';

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signIn();
    } catch {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
    navigate('/');
  };

  const handleSellClick = () => {
    if (hasAcceptedSellerTerms()) {
      navigate('/sell');
    } else {
      setTermsModalOpen(true);
    }
  };

  const handleMobileBack = () => {
    void hapticSelection();
    const historyIdx = typeof window.history.state?.idx === 'number' ? window.history.state.idx : 0;
    if (historyIdx > 0) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-[#FBFBFD]/88 pt-safe backdrop-blur-xl backdrop-saturate-150 dark:border-white/[0.08] dark:bg-[#000000]/82">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
          {/* Mobile contextual back header vs Brand logo */}
          {mobileTitle ? (
            <div className="flex min-w-0 items-center gap-1.5 lg:hidden">
              <button
                type="button"
                onClick={handleMobileBack}
                aria-label="Quay lại"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#1D1D1F] transition-colors active:bg-black/[0.06] dark:text-[#F5F5F7] dark:active:bg-white/[0.10]"
              >
                <ArrowLeft size={19} strokeWidth={2} />
              </button>
              <span className="truncate text-[15px] font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                {mobileTitle}
              </span>
            </div>
          ) : (
            <Link to="/" className="flex min-w-0 shrink-0 items-center gap-2 text-[#1D1D1F] dark:text-[#F5F5F7] lg:hidden">
              <img src="/logo.png" alt="VAHA Market" className="h-7 w-7 shrink-0 rounded-lg object-cover" />
              <span className="whitespace-nowrap text-[15px] font-semibold tracking-[-0.03em]">VAHA Market</span>
              <span className="rounded-full bg-[#0071E3]/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#0071E3] dark:bg-[#2997FF]/15 dark:text-[#2997FF]">
                Beta
              </span>
            </Link>
          )}

          {/* Desktop brand logo */}
          <Link to="/" className="hidden min-w-0 shrink-0 items-center gap-2 text-[#1D1D1F] dark:text-[#F5F5F7] lg:flex">
            <img src="/logo.png" alt="VAHA Market" className="h-7 w-7 shrink-0 rounded-lg object-cover" />
            <span className="whitespace-nowrap text-[15px] font-semibold tracking-[-0.03em]">VAHA Market</span>
            <span className="rounded-full bg-[#0071E3]/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#0071E3] dark:bg-[#2997FF]/15 dark:text-[#2997FF]">
              Beta 0.0.1
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="ml-2 hidden items-center gap-0.5 lg:flex">
            <NavLink to="/" end className={navLinkClass}>
              Khám phá
            </NavLink>
            {user && (
              <>
                <NavLink to="/messages" className={navLinkClass}>
                  <MessageSquare size={15} strokeWidth={1.75} /> Hộp thư <CountBadge count={chatUnread} />
                </NavLink>
                <NavLink to="/orders" className={navLinkClass}>
                  Đơn hàng <CountBadge count={alerts.total} />
                </NavLink>
                <NavLink to="/my-listings" className={navLinkClass}>
                  Tin của tôi
                </NavLink>
              </>
            )}
            <NavLink to="/transparency" className={navLinkClass}>
              Minh bạch
            </NavLink>
            <NavLink to="/support" className={navLinkClass}>
              Ủng hộ
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                <Shield size={15} strokeWidth={1.75} /> Quản trị
              </NavLink>
            )}
          </nav>

          {/* Right actions */}
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
            {user && (
              <Link
                to="/saved"
                title={priceDropCount > 0 ? `Tin đã lưu (${priceDropCount} tin giảm giá)` : `Tin đã lưu (${savedCount})`}
                aria-label="Tin đã lưu"
                className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#6E6E73] transition-colors hover:bg-black/[0.06] hover:text-[#1D1D1F] dark:text-[#A1A1A6] dark:hover:bg-white/[0.10] dark:hover:text-[#F5F5F7]"
              >
                <Bookmark size={16} strokeWidth={1.75} className={savedCount > 0 ? 'text-[#0071E3] dark:text-[#2997FF]' : ''} />
                {priceDropCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#0071E3] dark:bg-[#2997FF]" aria-hidden="true" />
                )}
              </Link>
            )}
            {user && <NotificationBell />}
            <ThemeToggleButton />

            {!blocked && (
              <button
                type="button"
                onClick={handleSellClick}
                aria-label="Đăng bán"
                className="btn-primary hidden h-8 shrink-0 whitespace-nowrap px-3.5 text-xs lg:inline-flex"
              >
                <Plus size={15} strokeWidth={2} />
                <span>Đăng bán</span>
              </button>
            )}

            {loading ? (
              <span className="hidden h-8 w-8 animate-pulse rounded-full bg-black/[0.06] dark:bg-white/[0.10] lg:inline-block" />
            ) : user ? (
              <div ref={menuRef} className="relative hidden lg:block">
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                >
                  <Avatar name={displayName} url={profile?.avatar_url ?? null} size={28} />
                  <ChevronDown size={14} strokeWidth={1.75} className="text-[#86868B]" />
                </button>
                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-black/[0.08] bg-white/95 py-1.5 backdrop-blur-xl dark:border-white/[0.10] dark:bg-[#161617]/95"
                  >
                    <div className="border-b border-black/[0.06] px-3.5 py-2.5 dark:border-white/[0.08]">
                      <p className="truncate text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">{displayName}</p>
                      <p className="truncate text-xs text-[#6E6E73] dark:text-[#86868B]">{user.email}</p>
                    </div>
                    <Link
                      role="menuitem"
                      to={`/u/${user.id}`}
                      className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#1D1D1F] transition-colors hover:bg-black/[0.04] dark:text-[#F5F5F7] dark:hover:bg-white/[0.06]"
                    >
                      <Store size={15} strokeWidth={1.75} className="text-[#86868B]" /> Trang cá nhân
                    </Link>
                    <Link
                      role="menuitem"
                      to="/saved"
                      className="flex items-center justify-between gap-2 px-3.5 py-2 text-sm text-[#1D1D1F] transition-colors hover:bg-black/[0.04] dark:text-[#F5F5F7] dark:hover:bg-white/[0.06]"
                    >
                      <span className="flex items-center gap-2.5">
                        <Bookmark size={15} strokeWidth={1.75} className="text-[#86868B]" /> Tin đã lưu
                      </span>
                      {savedCount > 0 && (
                        <span className="rounded-full bg-black/[0.06] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[#6E6E73] dark:bg-white/[0.10] dark:text-[#A1A1A6]">
                          {savedCount}
                        </span>
                      )}
                    </Link>
                    <Link
                      role="menuitem"
                      to="/notifications"
                      className="flex items-center justify-between gap-2 px-3.5 py-2 text-sm text-[#1D1D1F] transition-colors hover:bg-black/[0.04] dark:text-[#F5F5F7] dark:hover:bg-white/[0.06]"
                    >
                      <span className="flex items-center gap-2.5">
                        <Bell size={15} strokeWidth={1.75} className="text-[#86868B]" /> Thông báo
                      </span>
                      {dbUnreadCount > 0 && (
                        <span className="rounded-full bg-[#0071E3] px-2 py-0.5 text-[11px] font-medium tabular-nums text-white">
                          {dbUnreadCount}
                        </span>
                      )}
                    </Link>
                    <Link
                      role="menuitem"
                      to="/alerts"
                      className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#1D1D1F] transition-colors hover:bg-black/[0.04] dark:text-[#F5F5F7] dark:hover:bg-white/[0.06]"
                    >
                      <Search size={15} strokeWidth={1.75} className="text-[#86868B]" /> Từ khóa săn kèo
                    </Link>
                    <Link
                      role="menuitem"
                      to="/my-listings"
                      className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#1D1D1F] transition-colors hover:bg-black/[0.04] dark:text-[#F5F5F7] dark:hover:bg-white/[0.06]"
                    >
                      <Tag size={15} strokeWidth={1.75} className="text-[#86868B]" /> Tin của tôi
                    </Link>
                    <Link
                      role="menuitem"
                      to="/settings"
                      className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#1D1D1F] transition-colors hover:bg-black/[0.04] dark:text-[#F5F5F7] dark:hover:bg-white/[0.06]"
                    >
                      <Settings size={15} strokeWidth={1.75} className="text-[#86868B]" /> Cài đặt
                    </Link>
                    {canInstall && (
                      <button
                        role="menuitem"
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          void promptInstall();
                        }}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#0071E3] transition-colors hover:bg-black/[0.04] dark:text-[#2997FF] dark:hover:bg-white/[0.06]"
                      >
                        <Download size={15} strokeWidth={1.75} /> Cài ứng dụng
                      </button>
                    )}
                    <button
                      role="menuitem"
                      type="button"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#6E6E73] transition-colors hover:bg-black/[0.04] hover:text-[#1D1D1F] dark:text-[#86868B] dark:hover:bg-white/[0.06] dark:hover:text-[#F5F5F7]"
                    >
                      <LogOut size={15} strokeWidth={1.75} /> Đăng xuất
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn}
                className="btn-secondary h-8 min-h-0 px-3 text-xs"
              >
                <LogIn size={14} strokeWidth={1.85} />
                <span>Đăng nhập</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <SellerTermsModal
        open={termsModalOpen}
        onAccept={() => {
          setTermsModalOpen(false);
          navigate('/sell');
        }}
        onCancel={() => {
          setTermsModalOpen(false);
          navigate('/');
        }}
      />
    </>
  );
}

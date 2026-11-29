import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Compass, MessageSquare, Package, Plus, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { useNotifications } from '@/context/NotificationContext';
import { useOrderAlerts } from '@/context/OrderAlertsContext';
import { hapticImpact, hapticSelection } from '@/lib/native';
import SellerTermsModal, { hasAcceptedSellerTerms } from './SellerTermsModal';

export function shouldHideBottomNav(pathname: string): boolean {
  if (pathname.startsWith('/listing/')) return true;
  if (/^\/messages\/[^/]+/.test(pathname)) return true;
  if (pathname === '/sell' || pathname === '/create-listing' || /^\/sell\/[^/]+\/edit/.test(pathname)) return true;
  return false;
}

export default function MobileBottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isBanned, deviceBanned, isAdmin, signIn } = useAuth();
  const { unreadCount: chatUnread } = useChat();
  const { dbUnreadCount } = useNotifications();
  const alerts = useOrderAlerts();
  const [termsModalOpen, setTermsModalOpen] = useState(false);

  const blocked = (isBanned || deviceBanned) && !isAdmin;
  if (shouldHideBottomNav(location.pathname)) {
    return null;
  }

  const pathname = location.pathname;
  const isHome = pathname === '/';
  const isMessages = pathname === '/messages';
  const isOrders = pathname === '/orders' || pathname.startsWith('/orders/');
  const isMe =
    pathname === '/me' ||
    pathname === '/settings' ||
    pathname === '/saved' ||
    pathname === '/my-listings' ||
    pathname === '/alerts' ||
    pathname === '/notifications' ||
    pathname === '/transparency' ||
    pathname === '/support' ||
    pathname === '/terms' ||
    pathname === '/admin';

  const handleTabTap = () => {
    void hapticSelection();
  };

  const handleSellTap = () => {
    void hapticImpact('medium');
    if (blocked) return;
    if (!user) {
      void signIn();
      return;
    }
    if (hasAcceptedSellerTerms()) {
      navigate('/sell');
    } else {
      setTermsModalOpen(true);
    }
  };

  const tabClass = (active: boolean) =>
    `relative flex flex-1 select-none flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-medium transition-colors active:scale-95 ${
      active
        ? 'text-[#0071E3] dark:text-[#2997FF]'
        : 'text-[#6E6E73] dark:text-[#86868B]'
    }`;

  return (
    <>
      <nav
        aria-label="Điều hướng chính"
        className="hide-on-keyboard fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.07] bg-[#FBFBFD]/92 pb-safe backdrop-blur-xl backdrop-saturate-150 dark:border-white/[0.10] dark:bg-[#0A0A0C]/92 lg:hidden"
      >
        <div className="mx-auto flex h-[58px] max-w-lg items-center justify-around px-1">
          <Link to="/" onClick={handleTabTap} className={tabClass(isHome)}>
            <Compass size={21} strokeWidth={isHome ? 2.2 : 1.75} />
            <span>Khám phá</span>
          </Link>

          <Link to="/messages" onClick={handleTabTap} className={tabClass(isMessages)}>
            <span className="relative inline-flex">
              <MessageSquare size={21} strokeWidth={isMessages ? 2.2 : 1.75} />
              {user && chatUnread > 0 && (
                <span className="absolute -right-2 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0071E3] px-1 text-[9px] font-bold leading-none tabular-nums text-white">
                  {chatUnread > 99 ? '99+' : chatUnread}
                </span>
              )}
            </span>
            <span>Hộp thư</span>
          </Link>

          <div className="flex flex-1 items-center justify-center">
            <button
              type="button"
              onClick={handleSellTap}
              disabled={blocked}
              aria-label="Đăng bán sản phẩm"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#0071E3] text-white shadow-md shadow-[#0071E3]/25 transition-transform active:scale-90 disabled:opacity-40 dark:bg-[#2997FF] dark:text-[#000000]"
            >
              <Plus size={22} strokeWidth={2.4} />
            </button>
          </div>

          <Link to="/orders" onClick={handleTabTap} className={tabClass(isOrders)}>
            <span className="relative inline-flex">
              <Package size={21} strokeWidth={isOrders ? 2.2 : 1.75} />
              {user && alerts.total > 0 && (
                <span className="absolute -right-2 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold leading-none tabular-nums text-white">
                  {alerts.total > 99 ? '99+' : alerts.total}
                </span>
              )}
            </span>
            <span>Đơn hàng</span>
          </Link>

          <Link to="/me" onClick={handleTabTap} className={tabClass(isMe)}>
            <span className="relative inline-flex">
              <User size={21} strokeWidth={isMe ? 2.2 : 1.75} />
              {user && dbUnreadCount > 0 && (
                <span
                  className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-[#0071E3] dark:bg-[#2997FF]"
                  aria-hidden="true"
                />
              )}
            </span>
            <span>Tôi</span>
          </Link>
        </div>
      </nav>

      <SellerTermsModal
        open={termsModalOpen}
        onAccept={() => {
          setTermsModalOpen(false);
          navigate('/sell');
        }}
        onCancel={() => {
          setTermsModalOpen(false);
        }}
      />
    </>
  );
}

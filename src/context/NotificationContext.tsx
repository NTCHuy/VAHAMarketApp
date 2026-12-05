import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { App as CapApp } from '@capacitor/app';
import { ArrowRight, Bell, CheckCircle2, Package, ShieldAlert, Truck, Wallet, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatVND } from '@/lib/money';
import { listMyNotifications, markNotificationsRead } from '@/lib/notifications';
import {
  addMobileNotificationTapListener,
  clearDeliveredMobileNotifications,
  ensureMobileNotificationChannels,
  getMobileNotificationPermission,
  requestMobileNotificationPermission,
  showMobileLocalNotification,
} from '@/lib/mobileNotifications';
import { hapticImpact, isNativeApp } from '@/lib/native';
import {
  getCurrentPushSubscription,
  hasVapidPublicKey,
  isWebPushSupported,
  subscribeDevicePush,
  syncExistingPushSubscription,
  unsubscribeDevicePush,
} from '@/lib/push';
import { useAuth } from './AuthContext';
import type { Listing, Order, UserNotification } from '@/types';

type ToastKind = 'info' | 'success' | 'warning';

export interface AppToast {
  id: string;
  title: string;
  body: string;
  href?: string;
  actionLabel?: string;
  kind: ToastKind;
}

type BrowserPermission = NotificationPermission | 'unsupported';

interface NotificationContextValue {
  isNativeMobile: boolean;
  browserSupported: boolean;
  permission: BrowserPermission;
  browserEnabled: boolean;
  pushSupported: boolean;
  pushConfigured: boolean;
  pushSubscribed: boolean;
  pushBusy: boolean;
  requestBrowserPermission: () => Promise<BrowserPermission>;
  toggleBrowserNotifications: () => Promise<void>;
  sendTestNotification: () => Promise<void>;
  pushToast: (toast: Omit<AppToast, 'id'>, browserTag?: string) => void;
  dismissToast: (id: string) => void;
  dbNotifications: UserNotification[];
  dbUnreadCount: number;
  dbLoading: boolean;
  refreshDbNotifications: () => Promise<void>;
  markRead: (notificationId?: string | null) => Promise<void>;
}

const STORAGE_KEY = 'vaha-browser-notifications';
const TOAST_DURATION_MS = 6500;

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

function isBrowserNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

function getInitialPermission(nativeMobile: boolean): BrowserPermission {
  if (nativeMobile) return 'default';
  return isBrowserNotificationSupported() ? Notification.permission : 'unsupported';
}

function getSavedPreference(nativeMobile: boolean): boolean {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'on') return true;
    if (saved === 'off') return false;
    return nativeMobile;
  } catch {
    return nativeMobile;
  }
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const navigate = useNavigate();

  const isNativeMobile = isNativeApp();
  const browserSupported = isNativeMobile || isBrowserNotificationSupported();
  const pushSupported = isWebPushSupported();
  const pushConfigured = hasVapidPublicKey();

  const [permission, setPermission] = useState<BrowserPermission>(() => getInitialPermission(isNativeMobile));
  const [prefEnabled, setPrefEnabled] = useState<boolean>(() => getSavedPreference(isNativeMobile));
  const [pushSubscribed, setPushSubscribed] = useState<boolean>(false);
  const [pushBusy, setPushBusy] = useState<boolean>(false);
  const [toasts, setToasts] = useState<AppToast[]>([]);
  const [dbNotifications, setDbNotifications] = useState<UserNotification[]>([]);
  const [dbUnreadCount, setDbUnreadCount] = useState(0);
  const [dbLoading, setDbLoading] = useState(false);

  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const dedupeRef = useRef<Map<string, number>>(new Map());
  const initializedFeedRef = useRef(false);
  const seenDbIdsRef = useRef<Set<string>>(new Set());

  const browserEnabled = browserSupported && permission === 'granted' && prefEnabled;
  const browserEnabledRef = useRef(browserEnabled);
  browserEnabledRef.current = browserEnabled;
  const pushSubscribedRef = useRef(pushSubscribed);
  pushSubscribedRef.current = pushSubscribed;
  const dbNotificationsRef = useRef<UserNotification[]>(dbNotifications);
  dbNotificationsRef.current = dbNotifications;

  // Khởi tạo kênh thông báo Android, quyền hệ thống và lắng nghe thao tác chạm vào thông báo
  useEffect(() => {
    if (!isNativeMobile) return;
    let active = true;
    let removeTapListener: (() => Promise<void>) | null = null;

    void ensureMobileNotificationChannels();
    void getMobileNotificationPermission().then((state) => {
      if (active) setPermission(state);
    });

    void addMobileNotificationTapListener((href) => {
      if (active) navigate(href);
    }).then((remove) => {
      if (!active) {
        void remove();
        return;
      }
      removeTapListener = remove;
    });

    return () => {
      active = false;
      if (removeTapListener) void removeTapListener();
    };
  }, [isNativeMobile, navigate]);

  // Đồng bộ trạng thái Web Push của thiết bị khi chạy trên trình duyệt web
  useEffect(() => {
    if (isNativeMobile) {
      setPushSubscribed(false);
      return;
    }
    if (!userId) {
      setPushSubscribed(false);
      return;
    }
    let alive = true;
    if (browserEnabled && pushSupported && pushConfigured) {
      syncExistingPushSubscription().then((ok) => {
        if (alive) setPushSubscribed(ok);
      });
    } else if (pushSupported) {
      getCurrentPushSubscription().then((sub) => {
        if (!alive) return;
        if (sub && !prefEnabled) {
          void unsubscribeDevicePush().finally(() => {
            if (alive) setPushSubscribed(false);
          });
        } else {
          setPushSubscribed(Boolean(sub && browserEnabled));
        }
      });
    }
    return () => {
      alive = false;
    };
  }, [isNativeMobile, userId, browserEnabled, prefEnabled, pushSupported, pushConfigured]);

  const dismissToast = useCallback((id: string) => {
    const t = timersRef.current.get(id);
    if (t) {
      clearTimeout(t);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<AppToast, 'id'>, browserTag?: string) => {
      const now = Date.now();
      if (dedupeRef.current.size > 100) {
        dedupeRef.current.forEach((ts, key) => {
          if (now - ts > 60_000) dedupeRef.current.delete(key);
        });
      }
      if (browserTag) {
        const last = dedupeRef.current.get(browserTag);
        if (last && now - last < 4000) return;
        dedupeRef.current.set(browserTag, now);
      }

      if (isNativeMobile) {
        void hapticImpact(toast.kind === 'warning' ? 'medium' : 'light');
      }

      const id = `${now}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 3));

      const timer = setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, TOAST_DURATION_MS);
      timersRef.current.set(id, timer);

      if (isNativeMobile) {
        // Chỉ đẩy ra khay thông báo Android với các sự kiện thực (có browserTag)
        if (browserEnabledRef.current && browserTag) {
          void showMobileLocalNotification({
            title: toast.title,
            body: toast.body,
            href: toast.href,
            tag: browserTag,
          });
        }
        return;
      }

      if (browserEnabledRef.current && !pushSubscribedRef.current) {
        try {
          const n = new Notification(toast.title, {
            body: toast.body,
            icon: '/logo.png',
            badge: '/logo.png',
            tag: browserTag ?? id,
          });
          n.onclick = () => {
            window.focus();
            if (toast.href) navigate(toast.href);
            n.close();
          };
        } catch {
          // Bỏ qua nếu trình duyệt chặn Notification trong ngữ cảnh hiện tại
        }
      }
    },
    [isNativeMobile, navigate],
  );

  const requestBrowserPermission = useCallback(async (): Promise<BrowserPermission> => {
    if (!browserSupported) {
      pushToast({
        title: 'Thiết bị không hỗ trợ',
        body: 'Thiết bị hoặc trình duyệt này không hỗ trợ thông báo đẩy.',
        kind: 'warning',
      });
      return 'unsupported';
    }

    setPushBusy(true);
    try {
      if (isNativeMobile) {
        const nextPerm = await requestMobileNotificationPermission();
        setPermission(nextPerm);

        if (nextPerm === 'granted') {
          setPrefEnabled(true);
          try {
            localStorage.setItem(STORAGE_KEY, 'on');
          } catch {
            // ignore
          }
          pushToast({
            title: 'Đã bật thông báo trên điện thoại',
            body: 'Bạn sẽ nhận thông báo đơn hàng, tin nhắn và săn kèo ngay trên thanh trạng thái Android.',
            kind: 'success',
          });
        } else {
          setPrefEnabled(false);
          try {
            localStorage.setItem(STORAGE_KEY, 'off');
          } catch {
            // ignore
          }
          pushToast({
            title: 'Ứng dụng chưa có quyền thông báo',
            body: 'Hãy mở Cài đặt Android → Ứng dụng → VAHA Market → Thông báo để bật lại.',
            kind: 'warning',
          });
        }
        return nextPerm;
      }

      let nextPerm: NotificationPermission = Notification.permission;
      if (nextPerm === 'default') {
        try {
          nextPerm = await Notification.requestPermission();
        } catch {
          nextPerm = 'denied';
        }
      }
      setPermission(nextPerm);

      if (nextPerm === 'granted') {
        setPrefEnabled(true);
        try {
          localStorage.setItem(STORAGE_KEY, 'on');
        } catch {
          // ignore
        }

        let subscribed = false;
        if (userId && pushSupported && pushConfigured) {
          try {
            subscribed = await subscribeDevicePush();
          } catch {
            subscribed = false;
          }
        }
        setPushSubscribed(subscribed);

        pushToast({
          title: subscribed ? 'Đã bật thông báo nền' : 'Đã bật thông báo trình duyệt',
          body: subscribed
            ? 'Bạn vẫn nhận được thông báo ngay cả khi đã đóng trình duyệt.'
            : 'Bạn sẽ nhận thông báo khi đơn hàng, tin nhắn hoặc tin đăng có cập nhật.',
          kind: 'success',
        });
      } else {
        setPrefEnabled(false);
        setPushSubscribed(false);
        try {
          localStorage.setItem(STORAGE_KEY, 'off');
        } catch {
          // ignore
        }
        pushToast({
          title: 'Trình duyệt đang chặn thông báo',
          body: 'Bấm biểu tượng ổ khóa trên thanh địa chỉ và bật quyền Thông báo.',
          kind: 'warning',
        });
      }
      return nextPerm;
    } finally {
      setPushBusy(false);
    }
  }, [browserSupported, isNativeMobile, userId, pushSupported, pushConfigured, pushToast]);

  const toggleBrowserNotifications = useCallback(async () => {
    if (browserEnabled) {
      setPushBusy(true);
      try {
        if (isNativeMobile) {
          await clearDeliveredMobileNotifications();
        } else {
          await unsubscribeDevicePush();
        }
        browserEnabledRef.current = false;
        pushSubscribedRef.current = false;
        setPushSubscribed(false);
        setPrefEnabled(false);
        try {
          localStorage.setItem(STORAGE_KEY, 'off');
        } catch {
          // ignore
        }
        pushToast({
          title: isNativeMobile ? 'Đã tắt thông báo trên điện thoại' : 'Đã tắt thông báo đẩy',
          body: 'Bạn vẫn xem được mọi thông báo mới trong mục Thông báo khi mở ứng dụng.',
          kind: 'info',
        });
      } finally {
        setPushBusy(false);
      }
      return;
    }
    await requestBrowserPermission();
  }, [browserEnabled, isNativeMobile, pushToast, requestBrowserPermission]);

  const sendTestNotification = useCallback(async () => {
    if (!browserEnabledRef.current) {
      const perm = await requestBrowserPermission();
      if (perm !== 'granted') return;
    }

    if (isNativeMobile) {
      const ok = await showMobileLocalNotification({
        title: 'VAHA Market — Thông báo hoạt động tốt',
        body: 'Bạn sẽ nhận cảnh báo đơn hàng, tin nhắn trả giá và từ khóa săn kèo tại đây.',
        href: '/notifications',
        tag: `vaha-test-${Date.now()}`,
        channelId: 'vaha_general',
      });
      pushToast({
        title: ok ? 'Đã gửi thông báo thử nghiệm' : 'Không thể gửi thông báo thử',
        body: ok
          ? 'Kéo thanh trạng thái Android xuống để kiểm tra hiển thị và âm báo.'
          : 'Kiểm tra quyền Thông báo của VAHA Market trong Cài đặt Android.',
        kind: ok ? 'success' : 'warning',
      });
      return;
    }

    pushToast(
      {
        title: 'VAHA Market — Thông báo hoạt động tốt',
        body: 'Thông báo trên trình duyệt đã sẵn sàng nhận cập nhật mới.',
        href: '/notifications',
        kind: 'success',
      },
      `vaha-test-${Date.now()}`,
    );
  }, [isNativeMobile, pushToast, requestBrowserPermission]);

  // Dọn timer khi unmount
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  const refreshDbNotifications = useCallback(async () => {
    if (!userId) {
      initializedFeedRef.current = false;
      seenDbIdsRef.current.clear();
      setDbNotifications([]);
      setDbUnreadCount(0);
      return;
    }
    setDbLoading(true);
    try {
      const res = await listMyNotifications({ limit: 15, offset: 0 });
      const items = res.items ?? [];
      setDbNotifications(items);
      setDbUnreadCount(res.unread_count ?? 0);

      // Trên Android: nếu có thông báo chưa đọc mới xuất hiện lúc ứng dụng tạm dừng ở nền,
      // đẩy bù lên thanh trạng thái ngay khi đồng bộ lại.
      if (!initializedFeedRef.current) {
        items.forEach((item) => seenDbIdsRef.current.add(item.id));
        initializedFeedRef.current = true;
      } else {
        const newlyArrived = items.filter((item) => !item.is_read && !seenDbIdsRef.current.has(item.id));
        items.forEach((item) => seenDbIdsRef.current.add(item.id));
        if (seenDbIdsRef.current.size > 200) {
          seenDbIdsRef.current = new Set(items.map((item) => item.id));
        }

        if (isNativeMobile && browserEnabledRef.current && newlyArrived.length > 0) {
          if (newlyArrived.length <= 2) {
            newlyArrived.forEach((item) => {
              void showMobileLocalNotification({
                title: item.title,
                body: item.body || 'Mở VAHA Market để xem chi tiết.',
                href: item.href ?? '/notifications',
                tag: `db-notif-${item.id}`,
              });
            });
          } else {
            void showMobileLocalNotification({
              title: `Bạn có ${newlyArrived.length} thông báo mới`,
              body: newlyArrived[0].title,
              href: '/notifications',
              tag: `db-catchup-${newlyArrived[0].id}`,
            });
          }
        }
      }
    } catch {
      // Giữ trạng thái an toàn nếu migration 019 chưa chạy
    } finally {
      setDbLoading(false);
    }
  }, [userId, isNativeMobile]);

  const markRead = useCallback(
    async (notificationId?: string | null) => {
      if (!userId) return;
      if (notificationId === undefined || notificationId === null) {
        setDbNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
        setDbUnreadCount(0);
        if (isNativeMobile) {
          void clearDeliveredMobileNotifications();
        }
      } else {
        const target = dbNotificationsRef.current.find((n) => n.id === notificationId);
        const shouldDecrement = target ? !target.is_read : true;
        setDbNotifications((prev) =>
          prev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n)),
        );
        if (shouldDecrement) {
          setDbUnreadCount((c) => Math.max(0, c - 1));
        }
      }
      try {
        const remaining = await markNotificationsRead(notificationId);
        setDbUnreadCount(remaining);
      } catch {
        void refreshDbNotifications();
      }
    },
    [userId, isNativeMobile, refreshDbNotifications],
  );

  // Tải hộp thông báo ban đầu khi đăng nhập + đồng bộ lại khi quay lại ứng dụng
  useEffect(() => {
    void refreshDbNotifications();
    if (!userId) return;

    const poll = setInterval(() => void refreshDbNotifications(), 60_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshDbNotifications();
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    let active = true;
    let removeStateListener: (() => Promise<void>) | null = null;
    if (isNativeMobile) {
      void CapApp.addListener('appStateChange', ({ isActive }) => {
        if (!active || !isActive) return;
        void getMobileNotificationPermission().then((state) => {
          if (active) setPermission(state);
        });
        void refreshDbNotifications();
      }).then((handle) => {
        if (!active) {
          void handle.remove();
          return;
        }
        removeStateListener = () => handle.remove();
      });
    }

    return () => {
      active = false;
      clearInterval(poll);
      document.removeEventListener('visibilitychange', onVisible);
      if (removeStateListener) void removeStateListener();
    };
  }, [userId, isNativeMobile, refreshDbNotifications]);

  // Lắng nghe Realtime trên `orders`, `listings` và `user_notifications` (trên cùng 1 kênh)
  useEffect(() => {
    if (!userId) return;

    const handleSellerOrderUpdate = (payload: { new: Partial<Order>; old: Partial<Order> }) => {
      const next = payload.new;
      const prev = payload.old;
      if (!next.id || !next.status || next.status === prev.status) return;
      const itemTitle = next.listing_snapshot?.title ?? next.payment_code ?? 'Đơn hàng';
      const href = `/orders/${next.id}`;

      if (next.status === 'PAID_HELD') {
        pushToast(
          {
            title: 'Đơn hàng mới đã thanh toán',
            body: `Đơn "${itemTitle}" đã được sàn giữ tiền. Hãy quay video đóng gói 6 mặt và gửi hàng.`,
            href,
            actionLabel: 'Mở đơn',
            kind: 'success',
          },
          `order-paid-${next.id}`,
        );
      } else if (next.status === 'COMPLETED') {
        const payoutText = typeof next.seller_payout === 'number' ? ` (${formatVND(next.seller_payout)})` : '';
        pushToast(
          {
            title: 'Người mua đã nhận hàng',
            body: `Đơn "${itemTitle}" hoàn tất. Sàn đang chờ giải ngân${payoutText}.`,
            href,
            actionLabel: 'Xem đơn',
            kind: 'success',
          },
          `order-completed-${next.id}`,
        );
      } else if (next.status === 'PAID_OUT') {
        const payoutText = typeof next.seller_payout === 'number' ? ` ${formatVND(next.seller_payout)}` : '';
        pushToast(
          {
            title: 'Đã giải ngân thành công',
            body: `Đã chuyển${payoutText} cho đơn "${itemTitle}" về tài khoản của bạn.`,
            href,
            actionLabel: 'Xem chi tiết',
            kind: 'success',
          },
          `order-paidout-${next.id}`,
        );
      } else if (next.status === 'DISPUTED') {
        pushToast(
          {
            title: 'Đơn hàng có khiếu nại mới',
            body: `Đơn "${itemTitle}" đang chờ đối soát. Hãy kiểm tra và cung cấp bằng chứng.`,
            href,
            actionLabel: 'Xem đơn',
            kind: 'warning',
          },
          `order-disputed-${next.id}`,
        );
      }
    };

    const handleBuyerOrderUpdate = (payload: { new: Partial<Order>; old: Partial<Order> }) => {
      const next = payload.new;
      const prev = payload.old;
      if (!next.id || !next.status || next.status === prev.status) return;
      const itemTitle = next.listing_snapshot?.title ?? next.payment_code ?? 'Đơn hàng';
      const href = `/orders/${next.id}`;

      if (next.status === 'SHIPPED') {
        const carrierInfo = next.carrier && next.tracking_code ? ` (${next.carrier}: ${next.tracking_code})` : '';
        pushToast(
          {
            title: 'Đơn hàng đang giao',
            body: `"${itemTitle}" đã được gửi đi${carrierInfo}. Nhớ quay video mở hộp đủ 6 mặt.`,
            href,
            actionLabel: 'Theo dõi đơn',
            kind: 'info',
          },
          `order-shipped-${next.id}`,
        );
      } else if (next.status === 'REFUNDED') {
        pushToast(
          {
            title: 'Đơn hàng đã được hoàn tiền',
            body: `Sàn đã chuyển khoản hoàn tiền cho đơn "${itemTitle}".`,
            href,
            actionLabel: 'Xem đơn',
            kind: 'success',
          },
          `order-refunded-${next.id}`,
        );
      }
    };

    const handleListingUpdate = (payload: { new: Partial<Listing>; old: Partial<Listing> }) => {
      const next = payload.new;
      const prev = payload.old;
      if (!next.id || !next.status || next.status === prev.status) return;

      const title = next.title ?? 'Tin đăng';
      if (next.status === 'removed') {
        const reason = next.moderation_note ? ` Lý do: ${next.moderation_note}` : '';
        pushToast(
          {
            title: 'Tin đăng đã bị gỡ',
            body: `"${title}" đã bị gỡ khỏi sàn.${reason}`,
            href: '/my-listings',
            actionLabel: 'Xem tin của tôi',
            kind: 'warning',
          },
          `listing-removed-${next.id}`,
        );
        return;
      }

      if (prev.status && prev.status !== 'pending_review') return;

      if (next.status === 'active') {
        pushToast(
          {
            title: 'Tin đăng đã được duyệt',
            body: `"${title}" đã hiển thị trên sàn.`,
            href: `/listing/${next.id}`,
            actionLabel: 'Xem tin',
            kind: 'success',
          },
          `listing-approved-${next.id}`,
        );
      } else if (next.status === 'rejected') {
        const reason = next.rejection_reason ? ` Lý do: ${next.rejection_reason}` : '';
        pushToast(
          {
            title: 'Tin đăng cần chỉnh sửa',
            body: `"${title}" chưa được duyệt.${reason}`,
            href: '/my-listings',
            actionLabel: 'Sửa tin',
            kind: 'warning',
          },
          `listing-rejected-${next.id}`,
        );
      }
    };

    const channel = supabase
      .channel(`user-notifications:${userId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `seller_id=eq.${userId}` },
        (p) => handleSellerOrderUpdate(p as unknown as { new: Partial<Order>; old: Partial<Order> }),
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `buyer_id=eq.${userId}` },
        (p) => handleBuyerOrderUpdate(p as unknown as { new: Partial<Order>; old: Partial<Order> }),
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'listings', filter: `seller_id=eq.${userId}` },
        (p) => handleListingUpdate(p as unknown as { new: Partial<Listing>; old: Partial<Listing> }),
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'user_notifications', filter: `user_id=eq.${userId}` },
        (p) => {
          const item = (p as unknown as { new: UserNotification }).new;
          if (!item?.id) return;
          seenDbIdsRef.current.add(item.id);
          setDbNotifications((prev) => {
            if (prev.some((x) => x.id === item.id)) return prev;
            return [item, ...prev].slice(0, 15);
          });
          if (!item.is_read) setDbUnreadCount((c) => c + 1);

          const shouldToast =
            item.kind === 'REVIEW' ||
            item.kind === 'OFFER' ||
            item.kind === 'SAVED_SEARCH' ||
            item.kind === 'PRICE_DROP' ||
            item.kind === 'SYSTEM' ||
            (item.kind === 'LISTING' && item.title.includes('hết hạn'));

          if (shouldToast) {
            pushToast(
              {
                title: item.title,
                body: item.body,
                href: item.href ?? '/notifications',
                actionLabel: item.href ? 'Xem ngay' : 'Mở thông báo',
                kind:
                  item.kind === 'SAVED_SEARCH' || item.kind === 'REVIEW' || item.kind === 'PRICE_DROP'
                    ? 'success'
                    : 'info',
              },
              `db-notif-${item.id}`,
            );
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, pushToast]);

  const value = useMemo<NotificationContextValue>(
    () => ({
      isNativeMobile,
      browserSupported,
      permission,
      browserEnabled,
      pushSupported,
      pushConfigured,
      pushSubscribed,
      pushBusy,
      requestBrowserPermission,
      toggleBrowserNotifications,
      sendTestNotification,
      pushToast,
      dismissToast,
      dbNotifications,
      dbUnreadCount,
      dbLoading,
      refreshDbNotifications,
      markRead,
    }),
    [
      isNativeMobile,
      browserSupported,
      permission,
      browserEnabled,
      pushSupported,
      pushConfigured,
      pushSubscribed,
      pushBusy,
      requestBrowserPermission,
      toggleBrowserNotifications,
      sendTestNotification,
      pushToast,
      dismissToast,
      dbNotifications,
      dbUnreadCount,
      dbLoading,
      refreshDbNotifications,
      markRead,
    ],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} onNavigate={(href) => navigate(href)} />
    </NotificationContext.Provider>
  );
}

function ToastIcon({ kind, title }: { kind: ToastKind; title: string }) {
  if (title.includes('giải ngân')) return <Wallet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />;
  if (title.includes('đang giao')) return <Truck className="h-5 w-5 text-[#0071E3] dark:text-[#2997FF]" />;
  if (title.includes('thanh toán')) return <Package className="h-5 w-5 text-[#0071E3] dark:text-[#2997FF]" />;
  if (kind === 'success') return <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />;
  if (kind === 'warning') return <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400" />;
  return <Bell className="h-5 w-5 text-[#0071E3] dark:text-[#2997FF]" />;
}

function ToastContainer({
  toasts,
  onDismiss,
  onNavigate,
}: {
  toasts: AppToast[];
  onDismiss: (id: string) => void;
  onNavigate: (href: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 top-[calc(env(safe-area-inset-top,0px)+4.25rem)] z-50 mx-auto flex max-w-sm flex-col gap-2.5 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:top-auto sm:mx-0 sm:w-[calc(100vw-2rem)]"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className="pointer-events-auto overflow-hidden rounded-2xl border border-black/[0.08] bg-white/95 p-4 backdrop-blur-xl transition-all dark:border-white/[0.10] dark:bg-[#161617]/95"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 shrink-0">
              <ToastIcon kind={t.kind} title={t.title} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">{t.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#6E6E73] dark:text-[#A1A1A6]">{t.body}</p>
              {t.href && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigate(t.href!);
                    onDismiss(t.id);
                  }}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#0071E3] hover:underline dark:text-[#2997FF]"
                >
                  {t.actionLabel ?? 'Xem chi tiết'} <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Đóng thông báo"
              className="rounded-full p-1 text-[#86868B] transition-colors hover:bg-black/[0.06] hover:text-[#1D1D1F] dark:hover:bg-white/[0.10] dark:hover:text-[#F5F5F7]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function useNotifications(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications phải được dùng bên trong <NotificationProvider>.');
  return ctx;
}

import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { App as CapApp } from '@capacitor/app';
import { Keyboard } from '@capacitor/keyboard';
import { handleNativeAuthCallbackUrl } from '@/lib/auth';
import { APP_SCHEME, hideSplashScreen, isNativeApp } from '@/lib/native';
import { sanitizeRedirectPath } from '@/lib/url';

const ROOT_TABS = new Set(['/', '/messages', '/orders', '/me']);

/**
 * Cầu nối sự kiện hệ thống Android:
 * - Deep link & OAuth callback (`vn.vahamarket.app://...` và `https://vahamarket.vercel.app/...`)
 * - Nút Back vật lý / cử chỉ vuốt Back (đóng modal -> quay lại -> bấm 2 lần để thoát ở trang chủ)
 * - Trạng thái bàn phím ảo (ẩn thanh bottom tab để không chiếm màn hình khi gõ)
 * - Ẩn SplashScreen mượt sau khi UI sẵn sàng
 */
export default function NativeAppBridge() {
  const navigate = useNavigate();
  const location = useLocation();
  const locationRef = useRef(location);
  const lastBackPressRef = useRef(0);
  const [exitToast, setExitToast] = useState(false);

  locationRef.current = location;

  // 1) Ẩn SplashScreen sau khi React mount
  useEffect(() => {
    void hideSplashScreen();
  }, []);

  // 2) Đồng bộ trạng thái bàn phím ảo trên Android để CSS ẩn bottom nav khi gõ
  useEffect(() => {
    if (!isNativeApp()) return;
    let active = true;
    const handles: Array<{ remove: () => Promise<void> }> = [];

    const setOpen = (open: boolean) => {
      document.documentElement.dataset.keyboardOpen = open ? 'true' : 'false';
    };

    Promise.all([
      Keyboard.addListener('keyboardWillShow', () => setOpen(true)),
      Keyboard.addListener('keyboardDidShow', () => setOpen(true)),
      Keyboard.addListener('keyboardWillHide', () => setOpen(false)),
      Keyboard.addListener('keyboardDidHide', () => setOpen(false)),
    ])
      .then((list) => {
        if (!active) {
          list.forEach((h) => void h.remove());
          return;
        }
        handles.push(...list);
      })
      .catch(() => undefined);

    return () => {
      active = false;
      setOpen(false);
      handles.forEach((h) => void h.remove());
    };
  }, []);

  // 3) Deep link & OAuth callback
  useEffect(() => {
    if (!isNativeApp()) return;
    let active = true;
    let removeFn: (() => Promise<void>) | null = null;

    const handleUrl = async (rawUrl: string) => {
      if (!rawUrl) return;
      // Auth callback ưu tiên xử lý trước
      if (rawUrl.startsWith(`${APP_SCHEME}://auth-callback`)) {
        try {
          const target = await handleNativeAuthCallbackUrl(rawUrl);
          if (target && active) {
            navigate(target, { replace: true });
          }
        } catch {
          // Bỏ qua lỗi callback nếu phiên đã được thiết lập
        }
        return;
      }

      // Deep link vào tin đăng / trang nội bộ
      try {
        const parsed = new URL(rawUrl);
        let internalPath = '';
        if (parsed.protocol === `${APP_SCHEME}:`) {
          const hostPart = parsed.hostname ? `/${parsed.hostname}` : '';
          internalPath = `${hostPart}${parsed.pathname}${parsed.search}`;
        } else if (parsed.hostname === 'vahamarket.vercel.app') {
          internalPath = `${parsed.pathname}${parsed.search}`;
        }
        const safe = sanitizeRedirectPath(internalPath);
        if (safe && active) {
          navigate(safe);
        }
      } catch {
        // URL không hợp lệ
      }
    };

    CapApp.getLaunchUrl()
      .then((res) => {
        if (res?.url) void handleUrl(res.url);
      })
      .catch(() => undefined);

    CapApp.addListener('appUrlOpen', (event) => {
      void handleUrl(event.url);
    })
      .then((handle) => {
        if (!active) {
          void handle.remove();
          return;
        }
        removeFn = () => handle.remove();
      })
      .catch(() => undefined);

    return () => {
      active = false;
      if (removeFn) void removeFn();
    };
  }, [navigate]);

  // 4) Nút Back Android
  useEffect(() => {
    if (!isNativeApp()) return;
    let active = true;
    let removeFn: (() => Promise<void>) | null = null;
    let toastTimer: number | null = null;

    CapApp.addListener('backButton', ({ canGoBack }) => {
      // Nếu đang mở modal / dialog / lightbox, gửi phím Escape để đóng trước
      const openDialog = document.querySelector('[role="dialog"]');
      if (openDialog) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        const closeBtn = openDialog.querySelector<HTMLButtonElement>(
          'button[aria-label="Đóng"], button[aria-label="Close"]',
        );
        if (closeBtn) closeBtn.click();
        return;
      }

      const path = locationRef.current.pathname;
      const historyIdx = typeof window.history.state?.idx === 'number' ? window.history.state.idx : 0;

      if (!ROOT_TABS.has(path)) {
        if (historyIdx > 0 || canGoBack) {
          navigate(-1);
        } else {
          navigate('/', { replace: true });
        }
        return;
      }

      if (path !== '/') {
        navigate('/', { replace: true });
        return;
      }

      // Ở trang chủ: yêu cầu bấm Back 2 lần trong 2 giây để thoát app
      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        void CapApp.exitApp();
        return;
      }
      lastBackPressRef.current = now;
      setExitToast(true);
      if (toastTimer) window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => setExitToast(false), 2000);
    })
      .then((handle) => {
        if (!active) {
          void handle.remove();
          return;
        }
        removeFn = () => handle.remove();
      })
      .catch(() => undefined);

    return () => {
      active = false;
      if (toastTimer) window.clearTimeout(toastTimer);
      if (removeFn) void removeFn();
    };
  }, [navigate]);

  if (!exitToast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex justify-center px-4"
    >
      <div className="rounded-full bg-[#1D1D1F]/92 px-4 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-md dark:bg-[#F5F5F7]/92 dark:text-[#000000]">
        Bấm lần nữa để thoát VAHA Market
      </div>
    </div>
  );
}

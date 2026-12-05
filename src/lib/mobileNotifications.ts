import { LocalNotifications, type Channel } from '@capacitor/local-notifications';
import { isNativeApp } from '@/lib/native';
import { sanitizeRedirectPath } from '@/lib/url';

export type MobileNotificationChannelId = 'vaha_orders' | 'vaha_chat' | 'vaha_general';
export type MobilePermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

const ANDROID_CHANNELS: Channel[] = [
  {
    id: 'vaha_orders',
    name: 'Đơn hàng & Giao dịch',
    description: 'Cập nhật thanh toán, vận chuyển, giải ngân và tranh chấp đơn hàng.',
    importance: 4,
    visibility: 1,
    vibration: true,
    lights: true,
    lightColor: '#0071E3',
  },
  {
    id: 'vaha_chat',
    name: 'Tin nhắn & Trả giá',
    description: 'Tin nhắn mới và đề nghị trả giá từ người mua hoặc người bán.',
    importance: 4,
    visibility: 1,
    vibration: true,
    lights: true,
    lightColor: '#0071E3',
  },
  {
    id: 'vaha_general',
    name: 'Tin đăng & Săn kèo',
    description: 'Duyệt tin đăng, từ khóa săn kèo, giảm giá và thông báo hệ thống.',
    importance: 3,
    visibility: 1,
    vibration: true,
    lights: true,
    lightColor: '#0071E3',
  },
];

let channelsReady = false;

function mapPermission(raw: string | undefined): MobilePermissionState {
  if (raw === 'granted') return 'granted';
  if (raw === 'denied') return 'denied';
  return 'default';
}

/** Tạo ID số nguyên dương 32-bit ổn định cho Android NotificationManager từ tag/chuỗi. */
function hashNotificationId(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const positive = Math.abs(hash | 0);
  return positive === 0 ? 1001 : (positive % 2_000_000_000) + 1;
}

export function pickMobileNotificationChannel(href?: string, tag?: string): MobileNotificationChannelId {
  const key = `${tag ?? ''} ${href ?? ''}`.toLowerCase();
  if (key.includes('chat') || key.includes('/messages')) return 'vaha_chat';
  if (key.includes('order') || key.includes('/orders')) return 'vaha_orders';
  return 'vaha_general';
}

export async function ensureMobileNotificationChannels(): Promise<void> {
  if (!isNativeApp() || channelsReady) return;
  try {
    await Promise.all(ANDROID_CHANNELS.map((ch) => LocalNotifications.createChannel(ch)));
    channelsReady = true;
  } catch {
    // Một số thiết bị hoặc phiên bản Android cũ không hỗ trợ NotificationChannel
  }
}

export async function getMobileNotificationPermission(): Promise<MobilePermissionState> {
  if (!isNativeApp()) return 'unsupported';
  try {
    const res = await LocalNotifications.checkPermissions();
    return mapPermission(res.display);
  } catch {
    return 'unsupported';
  }
}

export async function requestMobileNotificationPermission(): Promise<MobilePermissionState> {
  if (!isNativeApp()) return 'unsupported';
  try {
    const current = await LocalNotifications.checkPermissions();
    let state = mapPermission(current.display);
    if (state !== 'granted') {
      const requested = await LocalNotifications.requestPermissions();
      state = mapPermission(requested.display);
    }
    if (state === 'granted') {
      await ensureMobileNotificationChannels();
    }
    return state;
  } catch {
    return 'denied';
  }
}

export async function showMobileLocalNotification(params: {
  title: string;
  body: string;
  href?: string;
  tag?: string;
  channelId?: MobileNotificationChannelId;
}): Promise<boolean> {
  if (!isNativeApp()) return false;
  try {
    await ensureMobileNotificationChannels();
    const seed = params.tag ?? `${params.title}:${Date.now()}`;
    const id = hashNotificationId(seed);
    const channelId = params.channelId ?? pickMobileNotificationChannel(params.href, params.tag);
    const safeHref = params.href ? sanitizeRedirectPath(params.href) : '/notifications';

    await LocalNotifications.schedule({
      notifications: [
        {
          id,
          title: params.title,
          body: params.body,
          channelId,
          smallIcon: 'ic_stat_vaha',
          iconColor: '#0071E3',
          autoCancel: true,
          extra: {
            href: safeHref ?? '/notifications',
          },
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}

export async function addMobileNotificationTapListener(
  onNavigate: (href: string) => void,
): Promise<() => Promise<void>> {
  if (!isNativeApp()) return async () => undefined;
  try {
    const handle = await LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
      const rawHref =
        typeof event.notification?.extra?.href === 'string'
          ? event.notification.extra.href
          : '/notifications';
      const safe = sanitizeRedirectPath(rawHref) ?? '/notifications';
      onNavigate(safe);
    });
    return () => handle.remove();
  } catch {
    return async () => undefined;
  }
}

export async function clearDeliveredMobileNotifications(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await LocalNotifications.removeAllDeliveredNotifications();
  } catch {
    // Bỏ qua nếu thiết bị không hỗ trợ
  }
}

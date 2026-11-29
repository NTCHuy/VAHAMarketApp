import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

export const APP_VERSION = '0.0.1-beta';
export const APP_BUILD_LABEL = 'Beta 0.0.1';
export const APP_SCHEME = 'vn.vahamarket.app';
export const AUTH_CALLBACK_URL = `${APP_SCHEME}://auth-callback`;
export const PUBLIC_WEB_ORIGIN = 'https://vahamarket.vercel.app';

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

export function getPlatformName(): string {
  return Capacitor.getPlatform();
}

export async function hapticImpact(level: 'light' | 'medium' | 'heavy' = 'light'): Promise<void> {
  if (!isNativeApp()) return;
  try {
    const style =
      level === 'heavy'
        ? ImpactStyle.Heavy
        : level === 'medium'
          ? ImpactStyle.Medium
          : ImpactStyle.Light;
    await Haptics.impact({ style });
  } catch {
    // Thiết bị không hỗ trợ rung phản hồi
  }
}

export async function hapticSelection(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await Haptics.selectionChanged();
  } catch {
    // Bỏ qua nếu thiết bị không hỗ trợ
  }
}

export async function syncNativeStatusBar(isDark: boolean): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light });
    await StatusBar.setBackgroundColor({ color: isDark ? '#000000' : '#FBFBFD' });
  } catch {
    // Bỏ qua nếu không thể cập nhật thanh trạng thái
  }
}

export async function hideSplashScreen(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await SplashScreen.hide();
  } catch {
    // Bỏ qua
  }
}

export async function openExternalUrl(url: string): Promise<void> {
  if (!url) return;
  if (isNativeApp()) {
    try {
      await Browser.open({ url });
      return;
    } catch {
      // Fallback sang window.open
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export async function openOAuthBrowser(url: string): Promise<void> {
  if (isNativeApp()) {
    await Browser.open({ url, windowName: '_self' });
    return;
  }
  window.location.assign(url);
}

export async function closeOAuthBrowser(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await Browser.close();
  } catch {
    // Chrome Custom Tabs có thể đã tự đóng
  }
}

export async function shareNativeContent(params: {
  title: string;
  text: string;
  url: string;
}): Promise<boolean> {
  if (isNativeApp()) {
    try {
      await Share.share({
        title: params.title,
        text: params.text,
        url: params.url,
        dialogTitle: 'Chia sẻ qua',
      });
      return true;
    } catch {
      return false;
    }
  }
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: params.title, text: params.text, url: params.url });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

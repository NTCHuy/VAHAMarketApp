import type { Session, User } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { sanitizeRedirectPath } from './url';
import {
  APP_SCHEME,
  AUTH_CALLBACK_URL,
  closeOAuthBrowser,
  isNativeApp,
  openOAuthBrowser,
} from './native';

const POST_AUTH_PATH_KEY = 'vaha-post-auth-path';

/**
 * Đăng nhập Google qua Supabase Auth.
 * - Trên Android App (Capacitor): mở Chrome Custom Tabs (vì Google chặn OAuth trong WebView)
 *   và nhận callback qua deep link `vn.vahamarket.app://auth-callback`.
 * - Trên Web: chuyển hướng trực tiếp như bản web.
 */
export async function signInWithGoogle(redirectPath: string = window.location.pathname): Promise<void> {
  const safePath = sanitizeRedirectPath(redirectPath);

  if (isNativeApp()) {
    try {
      sessionStorage.setItem(POST_AUTH_PATH_KEY, safePath);
    } catch {
      // ignore storage error
    }
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: AUTH_CALLBACK_URL,
        skipBrowserRedirect: true,
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error) throw error;
    if (data?.url) {
      await openOAuthBrowser(data.url);
    }
    return;
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}${safePath}`,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) throw error;
}

/**
 * Xử lý URL callback khi Chrome Custom Tabs chuyển hướng về ứng dụng Android.
 * Trả về đường dẫn cần điều hướng sau khi đăng nhập xong (hoặc null nếu không phải auth URL).
 */
export async function handleNativeAuthCallbackUrl(rawUrl: string): Promise<string | null> {
  if (!rawUrl.startsWith(`${APP_SCHEME}://auth-callback`)) {
    return null;
  }

  try {
    const parsed = new URL(rawUrl);
    const code = parsed.searchParams.get('code');

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) throw error;
    } else if (parsed.hash) {
      const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));
      const access_token = hashParams.get('access_token');
      const refresh_token = hashParams.get('refresh_token');
      if (access_token && refresh_token) {
        const { error } = await supabase.auth.setSession({ access_token, refresh_token });
        if (error) throw error;
      }
    }
  } finally {
    await closeOAuthBrowser();
  }

  let target = '/';
  try {
    const saved = sessionStorage.getItem(POST_AUTH_PATH_KEY);
    if (saved) target = sanitizeRedirectPath(saved);
    sessionStorage.removeItem(POST_AUTH_PATH_KEY);
  } catch {
    // ignore storage error
  }
  return target;
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

/** Lắng nghe đăng nhập/đăng xuất. Trả về hàm hủy đăng ký. */
export function onAuthChange(callback: (user: User | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session?.user ?? null));
  return () => data.subscription.unsubscribe();
}

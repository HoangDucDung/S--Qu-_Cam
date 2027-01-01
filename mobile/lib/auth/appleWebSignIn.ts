/**
 * Đăng nhập Apple trên Android qua trình duyệt (không có SDK). App mở trang Apple; Apple gửi kết quả cho máy chủ
 * (`login/apple/callback`); máy chủ chuyển về `soquy://auth/apple#…`; `app/+native-intent.ts` cất phần sau `#` vào bộ
 * nhớ rồi mở màn `auth/apple`.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { Linking } from 'react-native';
import { IS_EXPO_GO } from '@/constants/runtime';
import { hashNonce } from '@/lib/auth/appleAuthentication';
import { ProviderSignInError } from '@/lib/auth/providerSignInError';
import type { AppleCredential } from '@/types/auths/ProviderCredential';

const AUTHORIZE_URL = 'https://appleid.apple.com/auth/authorize';
const PENDING_KEY = 'soquy_apple_pending';
/** Quá thời gian này thì kết quả trả về không còn dùng được */
const PENDING_TTL_MS = 10 * 60 * 1000;
const RETURN_PATH = /^(?:[a-z][a-z0-9+.-]*:)?\/*(?:--\/)?auth\/apple\/?(?:\?[^#]*)?(?:#(.*))?$/i;

/** Lần mở trang Apple gần nhất. Lưu xuống máy vì Android có thể tắt app khi người dùng đang ở trình duyệt. */
interface PendingAppleWebSignIn {
  state: string;
  /** Nonce gốc */
  nonce: string;
  createdAt: number;
}

export type AppleReturn =
  | { type: 'success'; credential: AppleCredential }
  | { type: 'canceled' }
  | { type: 'failed' }
  /** `state` sai, thiếu hoặc quá hạn → không gọi máy chủ */
  | { type: 'invalid' };

/** Mở trang đăng nhập Apple trong trình duyệt. Kết quả quay về qua link, không qua giá trị trả về. */
export async function startAppleWebSignIn(): Promise<void> {
  if (IS_EXPO_GO) throw new ProviderSignInError('apple', 'expoGo');
  const clientId = process.env.EXPO_PUBLIC_APPLE_SERVICES_ID;
  const redirectUri = process.env.EXPO_PUBLIC_APPLE_REDIRECT_URL;
  if (!clientId || !redirectUri) throw new ProviderSignInError('apple', 'notConfigured');

  const pending: PendingAppleWebSignIn = { state: Crypto.randomUUID(), nonce: Crypto.randomUUID(), createdAt: Date.now() };
  const params: Record<string, string> = {
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code id_token',
    response_mode: 'form_post',
    scope: 'name email',
    state: pending.state,
    nonce: await hashNonce(pending.nonce),
  };
  // encodeURIComponent cho dấu cách thành %20 — Apple không nhận dấu +
  const query = Object.entries(params)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');
  try {
    await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(pending));
    await Linking.openURL(`${AUTHORIZE_URL}?${query}`);
  } catch {
    throw new ProviderSignInError('apple', 'failed');
  }
}

/** Phần sau `#` của link vừa nhận, chờ màn `auth/apple` lấy */
let returnedFragment: string | null = null;

/**
 * Link hệ thống đưa vào app: là link trả về của Apple → cất phần sau `#` (có token) và trả đường dẫn sạch cho router.
 * Link khác → trả nguyên. Không bao giờ ném lỗi.
 */
export function captureAppleReturn(path: string): string {
  const match = RETURN_PATH.exec(path);
  if (!match) return path;
  returnedFragment = match[1] ?? '';
  return '/auth/apple';
}

function parseFragment(fragment: string): Partial<Record<string, string>> {
  const values: Partial<Record<string, string>> = {};
  for (const pair of fragment.split('&')) {
    const at = pair.indexOf('=');
    if (at <= 0) continue;
    try {
      values[pair.slice(0, at)] = decodeURIComponent(pair.slice(at + 1));
    } catch {
      // Mã hoá hỏng → coi như không có giá trị này
    }
  }
  return values;
}

/** Đọc là xoá: mỗi lần mở trang Apple chỉ dùng được một lần, kể cả khi `state` sai */
async function takePending(): Promise<PendingAppleWebSignIn | null> {
  const raw = await AsyncStorage.getItem(PENDING_KEY);
  await AsyncStorage.removeItem(PENDING_KEY);
  if (!raw) return null;
  try {
    const pending = JSON.parse(raw) as PendingAppleWebSignIn;
    const age = Date.now() - pending.createdAt;
    return age >= 0 && age <= PENDING_TTL_MS ? pending : null;
  } catch {
    return null;
  }
}

/** Lấy kết quả Apple vừa trả về (dùng một lần), đã kiểm `state` */
export async function takeAppleReturn(): Promise<AppleReturn> {
  const fragment = returnedFragment;
  returnedFragment = null;
  // Mở màn mà không có link trả về → không đụng tới lần đăng nhập đang chờ
  if (fragment === null) return { type: 'invalid' };

  const values = parseFragment(fragment);
  const pending = await takePending();
  if (!pending || !values.state || values.state !== pending.state) return { type: 'invalid' };
  if (values.error === 'canceled') return { type: 'canceled' };
  if (values.error || !values.id_token) return { type: 'failed' };
  return {
    type: 'success',
    credential: {
      provider: 'apple',
      identityToken: values.id_token,
      nonce: pending.nonce,
      fullName: values.name?.trim() || null,
    },
  };
}

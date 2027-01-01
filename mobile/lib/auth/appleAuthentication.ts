import { Platform } from 'react-native';
import type * as AppleAuthenticationModule from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { IS_EXPO_GO } from '@/constants/runtime';
import { ProviderSignInError } from '@/lib/auth/providerSignInError';
import type { AppleCredential } from '@/types/auths/ProviderCredential';

/**
 * Nạp `expo-apple-authentication` an toàn: chỉ iOS có module native (Android không có SDK Apple); bản cài
 * build trước khi có thư viện → `require` ném lỗi, bắt lại để màn đăng nhập không crash (giống Google Sign-In).
 */
function loadAppleAuthentication(): typeof AppleAuthenticationModule | null {
  if (Platform.OS !== 'ios') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-apple-authentication') as typeof AppleAuthenticationModule;
  } catch {
    return null;
  }
}

export const AppleAuthentication = loadAppleAuthentication();

/** Máy này dùng được Sign in with Apple không (iOS 13+, bản cài có module) */
export async function isAppleSignInAvailable(): Promise<boolean> {
  if (!AppleAuthentication) return false;
  try {
    return await AppleAuthentication.isAvailableAsync();
  } catch {
    return false;
  }
}

/** Người dùng tự đóng hộp thoại Apple — không phải lỗi */
export class AppleSignInCanceledError extends Error {
  constructor() {
    super('Apple sign-in canceled');
    this.name = 'AppleSignInCanceledError';
  }
}

/** Mã dùng một lần để thu hồi quyền. Không yêu cầu lại tên hay email. */
export async function requestAppleAuthorizationCode(): Promise<string | null> {
  if (!AppleAuthentication || !(await isAppleSignInAvailable())) return null;
  try {
    const credential = await AppleAuthentication.signInAsync({ requestedScopes: [] });
    return credential.authorizationCode || null;
  } catch (error: unknown) {
    if ((error as { code?: string })?.code === 'ERR_REQUEST_CANCELED') throw new AppleSignInCanceledError();
    return null;
  }
}

/**
 * iOS: mở hộp thoại Sign in with Apple, xin họ tên + email. Mỗi lần tạo nonce mới: gửi bản băm cho Apple (ghi vào
 * token), giữ bản gốc gửi máy chủ → token không dùng lại được cho lần đăng nhập khác.
 *
 * @returns null khi người dùng huỷ
 * @throws ProviderSignInError
 */
export async function signInWithApple(): Promise<AppleCredential | null> {
  // Token lấy trong Expo Go mang mã app của Expo → máy chủ luôn từ chối
  if (IS_EXPO_GO) throw new ProviderSignInError('apple', 'expoGo');
  if (!AppleAuthentication || !(await isAppleSignInAvailable())) throw new ProviderSignInError('apple', 'missingModule');

  const nonce = Crypto.randomUUID();
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: await hashNonce(nonce),
    });
    if (!credential.identityToken) throw new ProviderSignInError('apple', 'failed');
    const fullName = credential.fullName ? AppleAuthentication.formatFullName(credential.fullName).trim() : '';
    return { provider: 'apple', identityToken: credential.identityToken, nonce, fullName: fullName || null };
  } catch (error: unknown) {
    if ((error as { code?: string } | null)?.code === 'ERR_REQUEST_CANCELED') return null;
    throw error instanceof ProviderSignInError ? error : new ProviderSignInError('apple', 'failed');
  }
}

/** SHA-256 hex chữ thường của nonce gốc — dạng Apple ghi vào token */
export function hashNonce(nonce: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);
}

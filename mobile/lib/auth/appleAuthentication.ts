import { Platform } from 'react-native';
import type * as AppleAuthenticationModule from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';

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

/** Kết quả đăng nhập Apple gửi lên máy chủ */
export interface AppleSignInResult {
  identityToken: string;
  /** Nonce gốc — Apple nhận bản băm SHA-256 (hex), máy chủ băm lại để so */
  nonce: string;
  /** Họ tên — chỉ có ở lần đầu người dùng cho phép */
  fullName: string | null;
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
 * Mở hộp thoại Sign in with Apple, xin họ tên + email. Mỗi lần tạo nonce mới: gửi bản băm cho Apple (ghi vào
 * token), giữ bản gốc gửi máy chủ → token không dùng lại được cho lần đăng nhập khác.
 *
 * @throws AppleSignInCanceledError khi người dùng huỷ
 * @throws Error khi máy không hỗ trợ hoặc Apple không trả identity token
 */
export async function signInWithApple(): Promise<AppleSignInResult> {
  if (!AppleAuthentication) throw new Error('Apple sign-in unavailable');

  const nonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);

  let credential: AppleAuthenticationModule.AppleAuthenticationCredential;
  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
  } catch (error: unknown) {
    if ((error as { code?: string })?.code === 'ERR_REQUEST_CANCELED') throw new AppleSignInCanceledError();
    throw error;
  }

  if (!credential.identityToken) throw new Error('Apple did not return an identity token');

  const fullName = credential.fullName ? AppleAuthentication.formatFullName(credential.fullName).trim() : '';
  return { identityToken: credential.identityToken, nonce, fullName: fullName || null };
}

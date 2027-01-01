import { router } from 'expo-router';
import { ErrorCode } from '@/constants/errorCode';
import { hasErrorCode } from '@/lib/errors/resolveErrorMessage';
import { ApiError } from '@/types/ApiError';

/** Lý do trả người dùng về màn đăng nhập. Chỉ các giá trị này được nhận từ tham số route — không truyền câu chữ. */
export const SIGN_IN_NOTICES = [
  'suspended',
  'apple-failed',
  'apple-retry',
  'apple-network',
  'apple-unavailable',
  'apple-invalid',
  'register-failed',
  'server-error',
] as const;
export type SignInNotice = (typeof SIGN_IN_NOTICES)[number];

export function parseSignInNotice(value: unknown): SignInNotice | null {
  return SIGN_IN_NOTICES.find((notice) => notice === value) ?? null;
}

/** Lỗi của `login/apple` khi đang ở màn chờ → lý do để màn đăng nhập hiện đúng câu (bảng "Xử lý lỗi" của auth-client.md) */
export function appleErrorNotice(error: unknown): SignInNotice {
  if (!(error instanceof ApiError)) return 'apple-failed';
  if (error.httpStatus === 0) return 'apple-network';
  if (hasErrorCode(error, ErrorCode.auth.externalProviderUnavailable)) return 'apple-unavailable';
  if (error.httpStatus >= 500) return 'server-error';
  if (hasErrorCode(error, ErrorCode.auth.invalidToken)) return 'apple-invalid';
  if (hasErrorCode(error, ErrorCode.auth.accountSuspended)) return 'suspended';
  if (hasErrorCode(error, ErrorCode.auth.registrationFailed)) return 'register-failed';
  return 'apple-failed';
}

/** Về màn đăng nhập (màn cũ còn trong lịch sử thì quay lại đúng nó), kèm lý do nếu có */
export function returnToSignIn(notice?: SignInNotice): void {
  router.dismissTo({ pathname: '/auth/login', params: notice ? { notice } : {} });
}

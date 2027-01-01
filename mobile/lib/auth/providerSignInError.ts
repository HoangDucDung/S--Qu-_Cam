import type { AuthProvider } from '@/types/auths/AuthProvider';

/**
 * - `expoGo`: đang chạy trong Expo Go
 * - `missingModule`: bản cài không có phần đăng nhập này
 * - `notConfigured`: thiếu client ID / Services ID trong `.env`
 * - `playServices`: máy Android thiếu Google Play Services
 * - `failed`: nhà cung cấp báo lỗi hoặc không trả token
 */
export type ProviderSignInReason = 'expoGo' | 'missingModule' | 'notConfigured' | 'playServices' | 'failed';

/** Không lấy được thông tin đăng nhập từ Google / Apple (chưa gọi máy chủ). Câu hiển thị: `resolveSignInError`. */
export class ProviderSignInError extends Error {
  constructor(
    readonly provider: AuthProvider,
    readonly reason: ProviderSignInReason
  ) {
    super(`${provider} sign-in: ${reason}`);
    this.name = 'ProviderSignInError';
  }
}

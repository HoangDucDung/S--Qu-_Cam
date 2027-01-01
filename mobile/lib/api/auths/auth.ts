/**
 * Auth API (`/api/auth/*`). Lỗi ném dưới dạng `ApiError`.
 *
 * Hai bước: `loginWith…` không bao giờ tạo tài khoản — chưa có thì trả `requiresRegistration` và không có token;
 * người dùng xác nhận tên + điều khoản xong mới gọi `registerWith…` với đúng token đó.
 */
import { authApi, setTokens, getRefreshToken, clearTokens } from '@/lib/apiClient';
import type { AuthResponse } from '@/types/auths/AuthResponse';
import type { LoginAppleInput } from '@/types/auths/LoginAppleInput';
import type { LoginGoogleInput } from '@/types/auths/LoginGoogleInput';
import type { RegisterAccountInput } from '@/types/auths/RegisterAccountInput';

/** Lưu cặp token, trừ khi máy chủ báo chưa có tài khoản (token rỗng) */
async function storeSession(response: AuthResponse): Promise<AuthResponse> {
  if (!response.requiresRegistration) await setTokens(response.accessToken, response.refreshToken);
  return response;
}

/** @throws ApiError 401/1002 token không hợp lệ · 401/1024 tài khoản bị khoá · 503/1025 Google lỗi */
export async function loginWithGoogle({ token }: LoginGoogleInput): Promise<AuthResponse> {
  return storeSession(await authApi.post<AuthResponse>('/auth/login/google', { token }));
}

/** @throws ApiError như `loginWithGoogle`, với Apple */
export async function loginWithApple({ identityToken, nonce }: LoginAppleInput): Promise<AuthResponse> {
  return storeSession(await authApi.post<AuthResponse>('/auth/login/apple', { identityToken, nonce }));
}

/** @throws ApiError như `loginWithGoogle`, thêm 400/107, 108 tên sai · 409/3131 điều khoản vừa đổi */
export async function registerWithGoogle(input: LoginGoogleInput & RegisterAccountInput): Promise<AuthResponse> {
  return storeSession(await authApi.post<AuthResponse>('/auth/register/google', input));
}

/** @throws ApiError như `registerWithGoogle`, với Apple */
export async function registerWithApple(input: LoginAppleInput & RegisterAccountInput): Promise<AuthResponse> {
  return storeSession(await authApi.post<AuthResponse>('/auth/register/apple', input));
}

/**
 * Đăng xuất — thu hồi refreshToken trên server, sau đó xoá local storage.
 * Nếu API thất bại (mạng lỗi, server lỗi), vẫn xoá local — không block user.
 */
export async function logout(): Promise<void> {
  const storedRefreshToken = await getRefreshToken();
  if (storedRefreshToken) {
    try {
      await authApi.post<void>('/auth/logout', { refreshToken: storedRefreshToken });
    } catch {
      // Bỏ qua lỗi API — tiếp tục xoá local
    }
  }
  await clearTokens();
}

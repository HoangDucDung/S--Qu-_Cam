/**
 * Auth API (`/api/auth/*`). Lỗi ném dưới dạng `ApiError`.
 *
 * Một luồng cho người mới và người cũ: `loginWith…` chưa có tài khoản thì máy chủ tạo ngay, luôn trả token
 * (`isNewAccount = true` khi vừa tạo). Không có bước xác nhận.
 */
import { authApi, setTokens, getRefreshToken, clearTokens } from '@/lib/apiClient';
import { APPLE_FULL_NAME_MAX_LENGTH } from '@/constants/fieldLimits';
import type { AuthResponse } from '@/types/auths/AuthResponse';
import type { LoginAppleInput } from '@/types/auths/LoginAppleInput';
import type { LoginGoogleInput } from '@/types/auths/LoginGoogleInput';

/** Phản hồi thô: đặc tả API cho phép các trường này null */
type AuthResponseDto = Omit<AuthResponse, 'fullName' | 'email' | 'roles'> & {
  fullName: string | null;
  email: string | null;
  roles: string[] | null;
};

async function storeSession(response: AuthResponseDto): Promise<AuthResponse> {
  await setTokens(response.accessToken, response.refreshToken);
  return { ...response, fullName: response.fullName ?? '', email: response.email ?? '', roles: response.roles ?? [] };
}

/** Cắt tên theo giới hạn của API, không để lại nửa emoji ở cuối */
function limitAppleName(fullName: string | null | undefined): string {
  return (fullName?.trim() ?? '').slice(0, APPLE_FULL_NAME_MAX_LENGTH).replace(/[\uD800-\uDBFF]$/, '').trim();
}

/** @throws ApiError 401/1002 token không hợp lệ · 401/1024 tài khoản bị khoá · 422/1007 không tạo được · 503/1025 Google lỗi */
export async function loginWithGoogle({ token }: LoginGoogleInput): Promise<AuthResponse> {
  return storeSession(await authApi.post<AuthResponseDto>('/auth/login/google', { token }));
}

/** Gửi kèm tên Apple nếu có (chỉ ở lần cấp quyền đầu). @throws ApiError như `loginWithGoogle`, với Apple */
export async function loginWithApple({ identityToken, nonce, fullName }: LoginAppleInput): Promise<AuthResponse> {
  const name = limitAppleName(fullName);
  return storeSession(
    await authApi.post<AuthResponseDto>('/auth/login/apple', { identityToken, nonce, ...(name ? { fullName: name } : {}) })
  );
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

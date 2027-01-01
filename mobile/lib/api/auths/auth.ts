/**
 * Service: Auth
 *
 * Tất cả API calls đến /api/auth/*
 * Ánh xạ 1-1 với AuthController.cs trong backend.
 *
 * Lỗi được ném dưới dạng ApiError:
 *   - login()    → 401 (AuthException) khi sai email/password
 *   - register() → 422 (BusinessException) khi email đã tồn tại / dữ liệu không hợp lệ
 */
import { authApi, setTokens, getRefreshToken, clearTokens } from '@/lib/apiClient';
import type { AuthResponse } from '@/types/auths/AuthResponse';
import type { LoginInput } from '@/types/auths/LoginInput';
import type { RegisterInput } from '@/types/auths/RegisterInput';
import type { VerifyEmailInput } from '@/types/auths/VerifyEmailInput';
import type { Verify2FALoginInput } from '@/types/auths/Verify2FALoginInput';
import type { ConfirmEnable2FAInput } from '@/types/auths/ConfirmEnable2FAInput';
import type { LoginGoogleInput } from '@/types/auths/LoginGoogleInput';
import type { LoginAppleInput } from '@/types/auths/LoginAppleInput';
import type { ChangePasswordInput } from '@/types/auths/ChangePasswordInput';
import type { ResetPasswordWithCodeInput } from '@/types/auths/ResetPasswordWithCodeInput';

/**
 * Đăng nhập bằng email + password.
 * Tự động lưu cặp JWT token vào AsyncStorage khi thành công.
 *
 * @throws ApiError(401) — Email hoặc mật khẩu không đúng
 */
export async function login(input: LoginInput): Promise<AuthResponse> {
  const data = await authApi.post<AuthResponse>('/auth/login', input);
  // Nếu cần 2FA, backend chưa cấp token — chỉ lưu khi thực sự có accessToken.
  if (data.accessToken) {
    await setTokens(data.accessToken, data.refreshToken);
  }
  return data;
}

/**
 * Đăng ký tài khoản mới.
 * Tự động lưu cặp JWT token vào AsyncStorage khi thành công.
 *
 * @throws ApiError(422) — Email đã tồn tại hoặc dữ liệu không hợp lệ
 */
export async function register(input: RegisterInput): Promise<AuthResponse> {
  // Backend KHÔNG cấp token khi register — user phải xác thực email trước.
  // Vì vậy không lưu token ở đây (tránh ghi giá trị rỗng đè lên storage).
  return authApi.post<AuthResponse>('/auth/register', input);
}

/**
 * Đăng nhập bằng Google ID Token.
 * Tự động lưu cặp JWT token vào AsyncStorage khi thành công.
 *
 * @throws ApiError(401) — Token Google không hợp lệ
 */
export async function loginWithGoogle(input: LoginGoogleInput): Promise<AuthResponse> {
  const data = await authApi.post<AuthResponse>('/auth/login/google', input);
  await setTokens(data.accessToken, data.refreshToken);
  return data;
}

/**
 * Đăng nhập bằng Apple (identity token + nonce gốc), cùng ý tưởng Google.
 * Tự động lưu cặp JWT token khi thành công.
 *
 * @throws ApiError(401) — Token Apple không hợp lệ (sai chữ ký / hạn / nonce)
 */
export async function loginWithApple(input: LoginAppleInput): Promise<AuthResponse> {
  const data = await authApi.post<AuthResponse>('/auth/login/apple', input);
  await setTokens(data.accessToken, data.refreshToken);
  return data;
}

/**
 * Xác thực email sau khi đăng ký — backend cấp token luôn (đăng nhập ngay).
 * Tài khoản bật 2FA: token rỗng → không lưu, người dùng đăng nhập lại như thường.
 *
 * @throws ApiError(422) — Mã xác thực không hợp lệ / đã hết hạn
 */
export async function verifyEmail(
  input: VerifyEmailInput
): Promise<Pick<AuthResponse, 'accessToken' | 'refreshToken'>> {
  const data = await authApi.post<AuthResponse | null>('/auth/verify-email', input);
  const accessToken = data?.accessToken ?? '';
  const refreshToken = data?.refreshToken ?? '';
  if (accessToken) {
    await setTokens(accessToken, refreshToken);
  }
  return { accessToken, refreshToken };
}

/**
 * Gửi lại mã OTP xác thực email.
 *
 * @throws ApiError(422) — Email đã được xác thực hoặc không tồn tại
 */
export async function resendVerificationEmail(email: string): Promise<void> {
  await authApi.post<void>('/auth/resend-verification-email', email);
}

/**
 * Xác thực mã 2FA khi đăng nhập.
 * Tự động lưu cặp JWT token vào AsyncStorage khi thành công.
 *
 * @throws ApiError(401) — Mã 2FA không đúng / hết hạn
 */
export async function verify2FALogin(input: Verify2FALoginInput): Promise<AuthResponse> {
  const data = await authApi.post<AuthResponse>('/auth/verify-2fa-login', input);
  await setTokens(data.accessToken, data.refreshToken);
  return data;
}

/**
 * Gửi mã kích hoạt 2FA đến email (yêu cầu đăng nhập).
 *
 * @throws ApiError(401) — Chưa đăng nhập
 */
export async function enable2FA(): Promise<void> {
  await authApi.post<void>('/auth/enable-2fa');
}

/**
 * Xác nhận mã và bật 2FA (yêu cầu đăng nhập).
 *
 * @throws ApiError(422) — Mã xác nhận không đúng
 */
export async function confirmEnable2FA(input: ConfirmEnable2FAInput): Promise<void> {
  await authApi.post<void>('/auth/confirm-enable-2fa', input);
}

/**
 * Đổi mật khẩu (yêu cầu đăng nhập); tài khoản Google chưa có mật khẩu → đặt lần đầu (`currentPassword: null`).
 * Phiên đăng nhập hiện tại giữ nguyên.
 *
 * @throws ApiError(422) — 1018 sai mật khẩu hiện tại / 1010 mật khẩu mới không hợp lệ
 */
export async function changePassword(input: ChangePasswordInput): Promise<void> {
  await authApi.post<void>('/auth/change-password', input);
}

/**
 * Quên mật khẩu — bước 1: gửi mã 6 số tới email. Máy chủ luôn trả 200 kể cả khi email chưa đăng ký.
 *
 * @throws ApiError(422) — 101 email trống / 1021 không gửi được email
 */
export async function requestPasswordReset(email: string): Promise<void> {
  await authApi.post<void>('/auth/forgot-password', { email });
}

/**
 * Quên mật khẩu — bước 2: xác nhận mã; đúng → máy chủ đặt mật khẩu ngẫu nhiên, gửi qua email và đăng xuất mọi thiết bị.
 *
 * @throws ApiError(422) — 1022 mã sai / hết hạn / 1023 sai quá 5 lần / 1021 không gửi được email
 */
export async function resetPasswordWithCode(input: ResetPasswordWithCodeInput): Promise<void> {
  await authApi.post<void>('/auth/forgot-password/verify', input);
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

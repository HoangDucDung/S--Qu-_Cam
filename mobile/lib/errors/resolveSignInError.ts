import { ErrorCode } from '@/constants/errorCode';
import { ErrorMessage, formatMessage } from '@/constants/errorMessage';
import { ProviderSignInError } from '@/lib/auth/providerSignInError';
import { hasErrorCode, resolveErrorMessage } from '@/lib/errors/resolveErrorMessage';
import { ApiError } from '@/types/ApiError';
import type { AuthProvider } from '@/types/auths/AuthProvider';

/** Tên riêng, không dịch */
export const PROVIDER_NAMES: Readonly<Record<AuthProvider, string>> = { google: 'Google', apple: 'Apple' };

export interface SignInErrorView {
  message: string;
  /** Mất mạng → màn dùng icon và nhãn "Thử lại" riêng */
  isNetwork: boolean;
}

/** Câu lỗi của bước đăng nhập / tạo tài khoản, nêu đúng tên nhà cung cấp */
export function resolveSignInError(error: unknown, provider: AuthProvider): SignInErrorView {
  const named = (template: string) => formatMessage(template, { provider: PROVIDER_NAMES[provider] });
  const view = (message: string, isNetwork = false): SignInErrorView => ({ message, isNetwork });
  const m = ErrorMessage.signIn;

  if (error instanceof ProviderSignInError) return view(named(m[error.reason]));
  if (error instanceof ApiError && error.httpStatus === 0) return view(m.network, true);
  if (hasErrorCode(error, ErrorCode.auth.externalProviderUnavailable)) return view(named(m.providerUnavailable));
  if (hasErrorCode(error, ErrorCode.auth.invalidToken)) return view(named(m.invalidToken));
  return view(resolveErrorMessage(error));
}

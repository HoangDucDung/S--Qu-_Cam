import { useMutation } from '@tanstack/react-query';
import { requestPasswordReset, resetPasswordWithCode } from '@/lib/api/auths/auth';

/**
 * Quên mật khẩu: `request` gửi mã 6 số tới email, `verify` xác nhận mã → máy chủ gửi mật khẩu mới qua email.
 * Không đụng cache (người dùng chưa đăng nhập).
 */
export function useForgotPassword() {
  const request = useMutation({ mutationFn: requestPasswordReset });
  const verify = useMutation({ mutationFn: resetPasswordWithCode });
  return { request, verify };
}

import { ErrorMessage } from '@/constants/errorMessage';
import { passwordError } from '@/lib/format/registerForm';

export interface ChangePasswordValues {
  current: string;
  next: string;
  confirm: string;
}

export type ChangePasswordErrors = Record<keyof ChangePasswordValues, string>;

export const EMPTY_CHANGE_PASSWORD_ERRORS: ChangePasswordErrors = { current: '', next: '', confirm: '' };

/**
 * Kiểm tra form Đổi mật khẩu ('' = hợp lệ). `hasPassword = false` (tài khoản Google) → không hỏi mật khẩu hiện tại.
 * Quy tắc mật khẩu mới dùng chung với Đăng ký (khớp Identity ở backend).
 */
export function validateChangePassword(values: ChangePasswordValues, hasPassword: boolean): ChangePasswordErrors {
  const m = ErrorMessage.changePassword;
  const errors = { ...EMPTY_CHANGE_PASSWORD_ERRORS };
  if (hasPassword && !values.current) errors.current = m.currentRequired;
  errors.next = passwordError(values.next);
  if (!errors.next && hasPassword && values.next === values.current) errors.next = m.sameAsCurrent;
  if (!values.confirm) errors.confirm = m.confirmRequired;
  else if (values.confirm !== values.next) errors.confirm = m.confirmMismatch;
  return errors;
}

export function hasChangePasswordErrors(errors: ChangePasswordErrors): boolean {
  return Object.values(errors).some(Boolean);
}

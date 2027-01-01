import { EMAIL_REGEX } from '@/lib/format/email';
import { FULL_NAME_MAX_LENGTH } from '@/constants/fieldLimits';
import { ErrorMessage } from '@/constants/errorMessage';
import type { RegisterFieldErrors } from '@/types/auths/RegisterFieldErrors';

/** Giới hạn tên khi đăng ký — cùng giới hạn sửa hồ sơ, khớp `RegisterDto.FullName` ở backend */
export const REGISTER_FULL_NAME_MAX = FULL_NAME_MAX_LENGTH;

export interface RegisterFormValues {
  email: string;
  password: string;
  /** Không bắt buộc */
  fullName: string;
}

export const EMPTY_REGISTER_ERRORS: RegisterFieldErrors = {
  email: '',
  password: '',
  fullName: '',
};

/** Lỗi đầu tiên của mật khẩu — khớp quy tắc Identity ở backend (≥ 6 ký tự, chữ thường, chữ hoa, số) */
export function passwordError(password: string): string {
  const m = ErrorMessage.register;
  if (!password) return m.passwordRequired;
  if (password.length < 6) return m.passwordTooShort;
  if (!/[a-z]/.test(password)) return m.passwordNeedsLower;
  if (!/[A-Z]/.test(password)) return m.passwordNeedsUpper;
  if (!/\d/.test(password)) return m.passwordNeedsDigit;
  return '';
}

/**
 * Kiểm tra form Đăng ký: email, mật khẩu bắt buộc; tên không bắt buộc (chỉ giới hạn độ dài).
 * Trả lỗi theo từng ô ('' = hợp lệ).
 */
export function validateRegisterForm(values: RegisterFormValues): RegisterFieldErrors {
  const m = ErrorMessage.register;
  const email = values.email.trim();
  const errors: RegisterFieldErrors = { ...EMPTY_REGISTER_ERRORS };

  if (!email) errors.email = m.emailRequired;
  else if (!EMAIL_REGEX.test(email)) errors.email = m.emailInvalid;

  errors.password = passwordError(values.password);

  if (values.fullName.trim().length > REGISTER_FULL_NAME_MAX) errors.fullName = m.fullNameTooLong;

  return errors;
}

export function hasRegisterErrors(errors: RegisterFieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}

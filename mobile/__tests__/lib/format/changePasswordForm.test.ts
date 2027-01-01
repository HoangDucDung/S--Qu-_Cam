import { hasChangePasswordErrors, validateChangePassword } from '@/lib/format/changePasswordForm';
import { ErrorMessage } from '@/constants/errorMessage';

describe('validateChangePassword', () => {
  it('hợp lệ → không lỗi', () => {
    const errors = validateChangePassword({ current: 'Cu12345', next: 'Moi12345', confirm: 'Moi12345' }, true);
    expect(hasChangePasswordErrors(errors)).toBe(false);
  });

  it('thiếu mật khẩu cũ / mới yếu / nhập lại sai', () => {
    expect(validateChangePassword({ current: '', next: 'abcdef', confirm: '' }, true)).toEqual({
      current: ErrorMessage.changePassword.currentRequired,
      next: ErrorMessage.register.passwordNeedsUpper,
      confirm: ErrorMessage.changePassword.confirmRequired,
    });
    expect(validateChangePassword({ current: 'Cu12345', next: 'Moi12345', confirm: 'Moi1234' }, true).confirm).toBe(
      ErrorMessage.changePassword.confirmMismatch
    );
  });

  it('mật khẩu mới trùng mật khẩu cũ', () => {
    expect(validateChangePassword({ current: 'Cu12345', next: 'Cu12345', confirm: 'Cu12345' }, true).next).toBe(
      ErrorMessage.changePassword.sameAsCurrent
    );
  });

  it('tài khoản chưa có mật khẩu (Google) → không hỏi mật khẩu cũ', () => {
    const errors = validateChangePassword({ current: '', next: 'Moi12345', confirm: 'Moi12345' }, false);
    expect(hasChangePasswordErrors(errors)).toBe(false);
  });
});

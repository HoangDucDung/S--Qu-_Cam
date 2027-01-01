import { hasRegisterErrors, validateRegisterForm } from '@/lib/format/registerForm';
import { ErrorMessage } from '@/constants/errorMessage';

const VALID = { email: 'a@b.vn', password: 'Abcdef1', fullName: '' };

describe('validateRegisterForm', () => {
  it('đủ email + mật khẩu, bỏ trống tên → hợp lệ', () => {
    const errors = validateRegisterForm(VALID);
    expect(hasRegisterErrors(errors)).toBe(false);
  });

  it('bỏ trống hết → lỗi email, mật khẩu; tên không lỗi', () => {
    const errors = validateRegisterForm({ email: ' ', password: '', fullName: '' });
    expect(errors).toEqual({
      email: ErrorMessage.register.emailRequired,
      password: ErrorMessage.register.passwordRequired,
      fullName: '',
    });
  });

  it('email có khoảng trắng hai đầu vẫn hợp lệ; sai định dạng → lỗi', () => {
    expect(validateRegisterForm({ ...VALID, email: '  a@b.vn ' }).email).toBe('');
    expect(validateRegisterForm({ ...VALID, email: 'a@b' }).email).toBe(ErrorMessage.register.emailInvalid);
  });

  it('tên quá 50 ký tự (cùng giới hạn sửa hồ sơ, khớp API) → lỗi', () => {
    expect(validateRegisterForm({ ...VALID, fullName: 'a'.repeat(51) }).fullName).toBe(
      ErrorMessage.register.fullNameTooLong
    );
    expect(validateRegisterForm({ ...VALID, fullName: 'a'.repeat(50) }).fullName).toBe('');
    expect(ErrorMessage.register.fullNameTooLong).toBe('Họ và tên tối đa 50 ký tự.');
  });
});

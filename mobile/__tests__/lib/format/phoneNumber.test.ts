import { formatPhoneNumber, isValidPhoneNumber, normalizePhoneNumber } from '@/lib/format/phoneNumber';
import { validateProfileInfo } from '@/lib/format/profileInfo';
import { ErrorMessage } from '@/constants/errorMessage';

describe('normalizePhoneNumber / isValidPhoneNumber (khớp backend)', () => {
  it.each([
    ['0912345678', '0912345678'],
    ['0912 345 678', '0912345678'],
    ['091.234.5678', '0912345678'],
    ['+84 912 345 678', '0912345678'],
    ['84912345678', '0912345678'],
    ['(+84) 35-123-4567', '0351234567'],
    ['0521234567', '0521234567'],
    ['0761234567', '0761234567'],
    ['0871234567', '0871234567'],
    ['0991234567', '0991234567'],
  ])('%s → %s (hợp lệ)', (input, expected) => {
    expect(normalizePhoneNumber(input)).toBe(expected);
    expect(isValidPhoneNumber(expected)).toBe(true);
  });

  it.each([
    '12345',
    '0212345678',
    '09123456789',
    '09a2345678',
    '0951234567', // 095 không cấp
    '0311234567', // 031 là đầu số cố định cũ
    '0501234567',
    '0711234567',
    '0801234567',
    '0123456789',
  ])('%s không hợp lệ', (input) => {
    expect(isValidPhoneNumber(normalizePhoneNumber(input))).toBe(false);
  });
});

describe('formatPhoneNumber', () => {
  it('nhóm 4-3-3; rỗng → null; số lạ giữ nguyên', () => {
    expect(formatPhoneNumber('0912345678')).toBe('0912 345 678');
    expect(formatPhoneNumber(null)).toBeNull();
    expect(formatPhoneNumber('')).toBeNull();
    expect(formatPhoneNumber('12345')).toBe('12345');
  });
});

describe('validateProfileInfo', () => {
  it('hợp lệ → họ tên gọn khoảng trắng, số chuẩn hoá', () => {
    expect(validateProfileInfo({ fullName: '  Nguyễn   An ', phoneNumber: '+84 912 345 678' })).toEqual({
      value: { fullName: 'Nguyễn An', phoneNumber: '0912345678' },
    });
  });

  it('số trống → null (xoá số)', () => {
    expect(validateProfileInfo({ fullName: 'An', phoneNumber: '  ' }).value).toEqual({ fullName: 'An', phoneNumber: null });
  });

  it('lỗi theo từng ô', () => {
    expect(validateProfileInfo({ fullName: ' ', phoneNumber: '123' }).errors).toEqual({
      fullName: ErrorMessage.profile.fullNameRequired,
      phoneNumber: ErrorMessage.profile.phoneInvalid,
    });
    expect(validateProfileInfo({ fullName: 'A'.repeat(51), phoneNumber: '' }).errors).toEqual({
      fullName: ErrorMessage.profile.nameTooLong,
    });
  });
});

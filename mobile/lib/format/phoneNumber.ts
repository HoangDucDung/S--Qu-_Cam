import { PROFILE_PHONE_MAX_LENGTH } from '@/constants/fieldLimits';

/**
 * Số di động Việt Nam — khớp quy tắc chuẩn hoá của backend (`UserSoQuyManager.NormalizePhoneNumber`):
 * bỏ khoảng trắng / chấm / gạch / ngoặc, "+84" hoặc "84" → "0", hợp lệ khi đúng 10 số và đầu số di động đang cấp:
 * 032–039 · 052, 055, 056, 058, 059 · 070, 076–079 · 081–089 · 090–094, 096–099.
 */
const PHONE_PATTERN = /^0(?:3[2-9]|5[25689]|7[06-9]|8[1-9]|9[0-46-9])\d{7}$/;
const SEPARATORS = /[\s.\-()]/g;

/** Số tối đa ký tự cho ô nhập (đủ cho "+84 912 345 678") — khớp `UserFieldConstants.PhoneNumberMaxLength` */
export const PHONE_INPUT_MAX_LENGTH = PROFILE_PHONE_MAX_LENGTH;

/** Bỏ ký tự trình bày và đổi mã quốc gia về "0" — KHÔNG kiểm tra hợp lệ ("" khi rỗng) */
export function normalizePhoneNumber(raw: string | null | undefined): string {
  let digits = (raw ?? '').replace(SEPARATORS, '');
  if (digits.startsWith('+84')) digits = `0${digits.slice(3)}`;
  else if (digits.startsWith('84') && digits.length === 11) digits = `0${digits.slice(2)}`;
  return digits;
}

/** Số đã chuẩn hoá có đúng dạng di động Việt Nam không */
export function isValidPhoneNumber(normalized: string): boolean {
  return PHONE_PATTERN.test(normalized);
}

/** Hiển thị "0912 345 678"; giá trị lạ giữ nguyên, rỗng → null */
export function formatPhoneNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const normalized = normalizePhoneNumber(phone);
  if (!isValidPhoneNumber(normalized)) return phone;
  return `${normalized.slice(0, 4)} ${normalized.slice(4, 7)} ${normalized.slice(7)}`;
}

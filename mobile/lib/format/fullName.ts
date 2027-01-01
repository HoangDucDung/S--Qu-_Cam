import { ErrorMessage } from '@/constants/errorMessage';
import { FULL_NAME_MAX_LENGTH } from '@/constants/fieldLimits';

/** Họ / Tên tách từ họ tên đầy đủ — `null` khi không có phần đó */
export interface ProfileNameParts {
  lastName: string | null; // "Họ"
  firstName: string | null; // "Tên"
}

/** Tối đa ký tự cho họ tên (khớp `UserFieldConstants.FullNameMaxLength` ở backend) */
export const NAME_PART_MAX_LENGTH = FULL_NAME_MAX_LENGTH;

function normalize(value: string | null | undefined): string {
  return (value ?? '').trim().replace(/\s+/g, ' ');
}

/**
 * Tách họ tên đầy đủ theo cách đặt tên người Việt: từ CUỐI là Tên, phần còn lại
 * là Họ ("Trần Lucifer" → Họ "Trần", Tên "Lucifer"). Backend mới lưu một chuỗi
 * họ tên đầy đủ nên tên kép ("Nguyễn Thị Minh Anh") cho Họ = "Nguyễn Thị Minh".
 */
export function splitFullName(fullName: string | null | undefined): ProfileNameParts {
  const words = normalize(fullName).split(' ').filter(Boolean);
  if (words.length === 0) return { lastName: null, firstName: null };

  const firstName = words[words.length - 1];
  const lastName = words.slice(0, -1).join(' ');
  return { lastName: lastName || null, firstName };
}

/**
 * Họ / Tên hiển thị của một hồ sơ: tách từ họ tên đầy đủ; chưa có họ tên → lấy username làm Tên
 * (giống fallback tên ở màn Home). Dùng ở Hồ sơ và Thông tin chung.
 */
export function profileNameParts(
  profile: { displayName?: string | null; username?: string | null } | null | undefined
): ProfileNameParts {
  if (profile?.displayName?.trim()) return splitFullName(profile.displayName);
  return { lastName: null, firstName: profile?.username || null };
}

/** Ghép Họ + Tên thành họ tên đầy đủ để lưu (chuẩn hoá khoảng trắng) */
export function joinFullName(lastName: string | null | undefined, firstName: string): string {
  return [normalize(lastName), normalize(firstName)].filter(Boolean).join(' ');
}

/** Lỗi theo từng ô của form sửa tên — object rỗng nghĩa là hợp lệ */
export function validateNameParts(parts: { lastName: string; firstName: string }): {
  lastName?: string;
  firstName?: string;
} {
  const errors: { lastName?: string; firstName?: string } = {};
  const lastName = normalize(parts.lastName);
  const firstName = normalize(parts.firstName);

  if (lastName.length > NAME_PART_MAX_LENGTH) {
    errors.lastName = ErrorMessage.profile.nameTooLong;
  }
  if (!firstName) {
    errors.firstName = ErrorMessage.profile.firstNameRequired;
  } else if (firstName.length > NAME_PART_MAX_LENGTH) {
    errors.firstName = ErrorMessage.profile.nameTooLong;
  }
  return errors;
}

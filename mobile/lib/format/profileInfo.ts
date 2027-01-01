import { ErrorMessage } from '@/constants/errorMessage';
import { NAME_PART_MAX_LENGTH } from '@/lib/format/fullName';
import { isValidPhoneNumber, normalizePhoneNumber } from '@/lib/format/phoneNumber';
import type { UpdateProfileInfoInput } from '@/types/business/UpdateProfileInfoInput';

export interface ProfileInfoErrors {
  fullName?: string;
  phoneNumber?: string;
}

/**
 * Kiểm tra form "Thông tin chung" (Họ và tên + Số điện thoại).
 * Hợp lệ → `{ value }` đã chuẩn hoá để gửi máy chủ (số rỗng = xoá số → null); không → `{ errors }` theo từng ô.
 */
export function validateProfileInfo(form: {
  fullName: string;
  phoneNumber: string;
}): { value: UpdateProfileInfoInput; errors?: undefined } | { value?: undefined; errors: ProfileInfoErrors } {
  const errors: ProfileInfoErrors = {};
  const fullName = form.fullName.trim().replace(/\s+/g, ' ');
  const phone = normalizePhoneNumber(form.phoneNumber);

  if (!fullName) errors.fullName = ErrorMessage.profile.fullNameRequired;
  else if (fullName.length > NAME_PART_MAX_LENGTH) errors.fullName = ErrorMessage.profile.nameTooLong;

  if (phone && !isValidPhoneNumber(phone)) errors.phoneNumber = ErrorMessage.profile.phoneInvalid;

  if (errors.fullName || errors.phoneNumber) return { errors };
  return { value: { fullName, phoneNumber: phone || null } };
}

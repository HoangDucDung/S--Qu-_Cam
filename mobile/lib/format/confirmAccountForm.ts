import { ErrorMessage } from '@/constants/errorMessage';
import { FULL_NAME_MAX_LENGTH } from '@/constants/fieldLimits';

export interface ConfirmAccountForm {
  fullName: string;
  acceptedTerms: boolean;
}

/** Lỗi theo từng ô — object rỗng nghĩa là hợp lệ */
export type ConfirmAccountErrors = Partial<Record<keyof ConfirmAccountForm, string>>;

/** Kiểm tra form "Tạo tài khoản mới"; báo cả hai lỗi cùng lúc */
export function validateConfirmAccount({ fullName, acceptedTerms }: ConfirmAccountForm): ConfirmAccountErrors {
  const errors: ConfirmAccountErrors = {};
  const name = fullName.trim();
  if (!name) errors.fullName = ErrorMessage.confirmAccount.nameRequired;
  else if (name.length > FULL_NAME_MAX_LENGTH) errors.fullName = ErrorMessage.profile.nameTooLong;
  if (!acceptedTerms) errors.acceptedTerms = ErrorMessage.confirmAccount.termsRequired;
  return errors;
}

import { validateConfirmAccount } from '@/lib/format/confirmAccountForm';
import { ErrorMessage } from '@/constants/errorMessage';

describe('validateConfirmAccount', () => {
  it.each(['', '   ', '\n\t'])('tên %p → báo chưa nhập tên', (fullName) => {
    expect(validateConfirmAccount({ fullName, acceptedTerms: true })).toEqual({ fullName: ErrorMessage.confirmAccount.nameRequired });
  });

  it('50 ký tự (không tính dấu cách thừa) → hợp lệ; 51 → báo quá dài', () => {
    expect(validateConfirmAccount({ fullName: `  ${'a'.repeat(50)}  `, acceptedTerms: true })).toEqual({});
    expect(validateConfirmAccount({ fullName: 'a'.repeat(51), acceptedTerms: true })).toEqual({ fullName: ErrorMessage.profile.nameTooLong });
  });

  it('thiếu cả tên và dấu đồng ý → hai lỗi cùng lúc', () => {
    expect(validateConfirmAccount({ fullName: '', acceptedTerms: false })).toEqual({
      fullName: ErrorMessage.confirmAccount.nameRequired,
      acceptedTerms: ErrorMessage.confirmAccount.termsRequired,
    });
  });
});

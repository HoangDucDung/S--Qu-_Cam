import { splitFullName, joinFullName, validateNameParts } from '@/lib/format/fullName';
import { ErrorMessage } from '@/constants/errorMessage';

describe('splitFullName', () => {
  it.each([
    ['Trần Lucifer', { lastName: 'Trần', firstName: 'Lucifer' }],
    ['Nguyễn Thị Minh Anh', { lastName: 'Nguyễn Thị Minh', firstName: 'Anh' }],
    ['  Lucifer  ', { lastName: null, firstName: 'Lucifer' }],
    ['Trần    Văn   An', { lastName: 'Trần Văn', firstName: 'An' }],
    ['', { lastName: null, firstName: null }],
    ['   ', { lastName: null, firstName: null }],
    [null, { lastName: null, firstName: null }],
    [undefined, { lastName: null, firstName: null }],
  ])('tách %p', (input, expected) => {
    expect(splitFullName(input)).toEqual(expected);
  });
});

describe('joinFullName', () => {
  it('chỉ có Tên → trả về Tên', () => {
    expect(joinFullName(null, 'An')).toBe('An');
    expect(joinFullName('', 'An')).toBe('An');
  });

  it('chuẩn hoá khoảng trắng hai đầu và giữa các từ', () => {
    expect(joinFullName(' Nguyen ', ' An ')).toBe('Nguyen An');
    expect(joinFullName('Nguyễn   Thị', 'Minh  Anh')).toBe('Nguyễn Thị Minh Anh');
  });
});

describe('validateNameParts', () => {
  it('hợp lệ → không có lỗi', () => {
    expect(validateNameParts({ lastName: '', firstName: 'An' })).toEqual({});
  });

  it('Tên chỉ có khoảng trắng → bắt buộc nhập', () => {
    expect(validateNameParts({ lastName: 'Nguyen', firstName: '   ' })).toEqual({
      firstName: ErrorMessage.profile.firstNameRequired,
    });
  });

  it('Họ hoặc Tên dài hơn 50 ký tự → báo quá dài', () => {
    const long = 'a'.repeat(51);
    expect(validateNameParts({ lastName: long, firstName: long })).toEqual({
      lastName: ErrorMessage.profile.nameTooLong,
      firstName: ErrorMessage.profile.nameTooLong,
    });
  });

  it('đúng 50 ký tự (sau khi trim) vẫn hợp lệ', () => {
    expect(validateNameParts({ lastName: '', firstName: ` ${'a'.repeat(50)} ` })).toEqual({});
  });
});

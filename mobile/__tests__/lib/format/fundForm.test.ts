import { formatMoney, fundTypeName } from '@/lib/format/fund';
import { NEW_FUND_VALUES, isFundFormChanged, isFundNameMissing, toFundInput } from '@/lib/format/fundForm';

describe('biểu mẫu quỹ', () => {
  it('quỹ mới chọn sẵn Du lịch và cần duyệt', () => {
    expect(NEW_FUND_VALUES).toMatchObject({ type: 'travel', requiresApproval: true });
  });

  it('tên chỉ có dấu cách = chưa nhập', () => {
    expect(isFundNameMissing({ ...NEW_FUND_VALUES, name: '   ' })).toBe(true);
    expect(isFundNameMissing({ ...NEW_FUND_VALUES, name: ' A ' })).toBe(false);
  });

  it('tên loại tự đặt chỉ gửi khi loại là Khác', () => {
    const values = { ...NEW_FUND_VALUES, name: ' Đà Lạt ', customTypeName: ' Từ thiện ' };
    expect(toFundInput(values)).toMatchObject({ name: 'Đà Lạt', customTypeName: '' });
    expect(toFundInput({ ...values, type: 'other' }).customTypeName).toBe('Từ thiện');
  });

  it('chỉ thêm dấu cách thì không tính là thay đổi, đổi ảnh thì có', () => {
    const initial = { ...NEW_FUND_VALUES, name: 'Đà Lạt' };
    expect(isFundFormChanged({ ...initial, name: 'Đà Lạt ' }, initial)).toBe(false);
    expect(isFundFormChanged({ ...initial, imageUri: 'file:///a.jpg' }, initial)).toBe(true);
  });
});

describe('hiển thị quỹ', () => {
  it('số tiền có dấu chấm ngăn nghìn, âm có dấu trừ', () => {
    expect([1500000, 0, -300000].map(formatMoney)).toEqual(['1.500.000 đ', '0 đ', '- 300.000 đ']);
  });

  it('loại Khác hiện tên tự đặt, bỏ trống thì hiện "Khác"', () => {
    expect(fundTypeName('other', 'Quỹ từ thiện')).toBe('Quỹ từ thiện');
    expect(fundTypeName('other', ' ')).toBe('Khác');
    expect(fundTypeName('travel', 'Quỹ từ thiện')).toBe('Du lịch');
  });
});

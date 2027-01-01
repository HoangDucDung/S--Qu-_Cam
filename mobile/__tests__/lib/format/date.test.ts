import { formatDate } from '@/lib/format/date';

describe('formatDate', () => {
  it('định dạng dd/MM/yyyy có số 0 đứng đầu', () => {
    // Dùng giờ trưa để không lệch ngày ở mọi múi giờ
    expect(formatDate('2026-03-05T12:00:00')).toBe('05/03/2026');
  });

  it('null/undefined/rỗng → null', () => {
    expect(formatDate(null)).toBeNull();
    expect(formatDate(undefined)).toBeNull();
    expect(formatDate('')).toBeNull();
  });

  it('chuỗi không phải ngày → null', () => {
    expect(formatDate('không phải ngày')).toBeNull();
  });
});

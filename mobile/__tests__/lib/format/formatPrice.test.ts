import {
  formatPriceShort,
  formatPriceShortWithCurrency,
  formatPriceWithCurrency,
} from '@/lib/format/formatPrice';
import { parsePriceInput } from '@/lib/format/priceInput';

describe('formatPriceShort', () => {
  it.each([
    [0, '0'],
    [50_000, '50k'],
    [950_000, '950k'],
    [1_000_000, '1 tr'],
    [2_500_000, '2,5 tr'],
    [1_050_000, '1,05 tr'],
    [5_000_000, '5 tr'],
  ])('%d → %s', (vnd, expected) => {
    expect(formatPriceShort(vnd)).toBe(expected);
  });
});

describe('giá kèm đơn vị', () => {
  it('VND: dấu chấm hàng nghìn + "đ"; USD: "$" đứng trước, dấu phẩy hàng nghìn', () => {
    expect(formatPriceWithCurrency(150_000, 'VND')).toBe('150.000đ');
    expect(formatPriceWithCurrency(12, 'USD')).toBe('$12');
    expect(formatPriceWithCurrency(1_200, 'USD')).toBe('$1,200');
  });

  it('rút gọn: VND như formatPriceShort, USD giữ "$"', () => {
    expect(formatPriceShortWithCurrency(50_000, 'VND')).toBe('50k');
    expect(formatPriceShortWithCurrency(15, 'USD')).toBe('$15');
  });
});

describe('parsePriceInput', () => {
  it.each([
    ['150.000', 150_000],
    ['12$', 12],
    ['1a2b3', 123],
    ['', null],
    ['abc', null],
    ['0', 0],
  ])('"%s" → %s', (raw, expected) => {
    expect(parsePriceInput(raw, 9)).toBe(expected);
  });

  it('cắt theo số chữ số tối đa', () => {
    expect(parsePriceInput('1234567890123', 9)).toBe(123_456_789);
  });
});

import type { PriceCurrency } from '@/types/business/PriceCurrency';

const THOUSAND = 1_000;
const MILLION = 1_000_000;

/** Giá đầy đủ, ngăn cách hàng nghìn bằng dấu chấm: 100000 → "100.000" (không phụ thuộc Intl của Hermes) */
export function formatPriceFull(vnd: number): string {
  return Math.round(vnd)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Giá rút gọn hiển thị dưới thanh trượt "Giá tiền (VND)/ Người":
 * 0 → "0", 50.000 → "50k", 1.000.000 → "1 tr", 2.500.000 → "2,5 tr".
 */
export function formatPriceShort(vnd: number): string {
  if (vnd >= MILLION) {
    // Tối đa 2 chữ số thập phân, bỏ số 0 thừa, dấu thập phân kiểu Việt Nam
    const millions = Number((vnd / MILLION).toFixed(2)).toString().replace('.', ',');
    return `${millions} tr`;
  }
  if (vnd >= THOUSAND) return `${Math.round(vnd / THOUSAND)}k`;
  return vnd.toString();
}

/** Giá đầy đủ kèm đơn vị: 150000 VND → "150.000đ", 12 USD → "$12" */
export function formatPriceWithCurrency(amount: number, currency: PriceCurrency): string {
  return currency === 'USD' ? `$${formatPriceFull(amount).replace(/\./g, ',')}` : `${formatPriceFull(amount)}đ`;
}

/** Giá rút gọn kèm đơn vị (chip, nhãn bộ lọc): 50000 VND → "50k", 12 USD → "$12" */
export function formatPriceShortWithCurrency(amount: number, currency: PriceCurrency): string {
  return currency === 'USD' ? `$${formatPriceFull(amount).replace(/\./g, ',')}` : formatPriceShort(amount);
}

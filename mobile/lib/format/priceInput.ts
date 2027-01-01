/**
 * Chữ gõ trong ô giá → số nguyên: chỉ giữ chữ số (bỏ dấu chấm hàng nghìn, chữ cái, ký hiệu…),
 * cắt còn `maxDigits` chữ số; không còn chữ số nào → null (chưa nhập).
 * "150.000" → 150000, "12$" → 12, "" → null.
 */
export function parsePriceInput(raw: string, maxDigits: number): number | null {
  const digits = raw.replace(/\D/g, '').slice(0, maxDigits);
  return digits ? Number(digits) : null;
}

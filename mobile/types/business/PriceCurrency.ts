/** Đơn vị tiền của giá mỗi người — lưu đúng đơn vị người dùng nhập (máy chủ: 0 = VND, 1 = USD) */
export type PriceCurrency = 'VND' | 'USD';

export const DEFAULT_PRICE_CURRENCY: PriceCurrency = 'VND';

export const PRICE_CURRENCIES: readonly PriceCurrency[] = ['VND', 'USD'];

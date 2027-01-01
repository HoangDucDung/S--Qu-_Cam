import { create } from 'zustand';
import type { AuthProvider } from '@/types/auths/AuthProvider';

interface NewAccountNoticeState {
  /** Cách đăng nhập vừa tạo tài khoản; null = không có gì để báo */
  provider: AuthProvider | null;
  show: (provider: AuthProvider) => void;
  dismiss: () => void;
}

/**
 * Báo "tài khoản mới" ở trang chủ ngay sau lần đăng nhập vừa tạo tài khoản (`AuthResponse.isNewAccount`, FR-010).
 * CHỈ nằm trong bộ nhớ — đóng, đăng xuất hoặc tắt app là mất. Không thêm persist, không đưa vào tham số route.
 */
export const useNewAccountNoticeStore = create<NewAccountNoticeState>((set) => ({
  provider: null,
  show: (provider) => set({ provider }),
  dismiss: () => set({ provider: null }),
}));

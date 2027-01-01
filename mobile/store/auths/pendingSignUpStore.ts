import { create } from 'zustand';
import type { ProviderCredential } from '@/types/auths/ProviderCredential';

/** Người vừa chọn tài khoản Google / Apple chưa có ở Sổ Quỹ, đang chờ xác nhận tên và điều khoản */
export interface PendingSignUp {
  credential: ProviderCredential;
  /** Tên gợi ý, có thể rỗng */
  suggestedName: string;
  email: string;
  /** Phiên bản điều khoản sẽ hỏi đồng ý */
  legalVersion: string;
}

interface PendingSignUpState {
  pending: PendingSignUp | null;
  set: (pending: PendingSignUp) => void;
  clear: () => void;
}

/** CHỈ nằm trong bộ nhớ — thoát màn xác nhận hoặc tắt app là mất. Không thêm persist. */
export const usePendingSignUpStore = create<PendingSignUpState>((set) => ({
  pending: null,
  set: (pending) => set({ pending }),
  clear: () => set({ pending: null }),
}));

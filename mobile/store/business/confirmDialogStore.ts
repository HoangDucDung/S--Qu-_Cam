import { create } from 'zustand';

/**
 * Hộp xác nhận thao tác phá huỷ (Xoá tài khoản, Đăng xuất, Bỏ thay đổi…) — hiển thị bằng popup chung của app
 * (`ConfirmDialogHost` ở `app/_layout`) thay cho Alert hệ thống. Mở qua `confirmDestructive` (`lib/feedback.ts`).
 * Chỉ một hộp tại một thời điểm: mở hộp mới thay hộp cũ. Không persist.
 */
export interface ConfirmRequest {
  title: string;
  message: string;
  /** Nhãn nút phá huỷ (nút đỏ) */
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel?: () => void;
  key: number;
}

interface ConfirmDialogState {
  request: ConfirmRequest | null;
  open: (request: Omit<ConfirmRequest, 'key'>) => void;
  close: () => void;
}

let seq = 0;

export const useConfirmDialogStore = create<ConfirmDialogState>((set) => ({
  request: null,
  open: (request) => set({ request: { ...request, key: ++seq } }),
  close: () => set({ request: null }),
}));

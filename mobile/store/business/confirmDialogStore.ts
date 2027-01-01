import { create } from 'zustand';
import type { IllustrationName } from '@/components/ui/Illustration';

/**
 * Hộp xác nhận (Xoá tài khoản, Đăng xuất, Bỏ thay đổi…) — bảng trượt chung của app
 * (`ConfirmDialogHost` ở `app/_layout`) thay cho Alert hệ thống. Mở qua `confirmDestructive` (`lib/feedback.ts`).
 * Chỉ một hộp tại một thời điểm: mở hộp mới thay hộp cũ. Không persist.
 */
export interface ConfirmRequest {
  title: string;
  message: string;
  /** Nhãn nút làm tiếp */
  confirmLabel: string;
  /** Bỏ trống → bảng chỉ báo tin, một nút */
  cancelLabel?: string;
  /** `destructive` (mặc định): nút đỏ — không khôi phục được; `neutral`: nút mực (VD Đăng xuất); `info`: nút cam, chỉ báo tin */
  tone?: 'destructive' | 'neutral' | 'info';
  /** Hình minh hoạ trên đầu bảng */
  art?: IllustrationName;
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

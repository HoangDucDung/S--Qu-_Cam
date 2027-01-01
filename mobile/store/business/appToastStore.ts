import { create } from 'zustand';

/**
 * Thông báo nhỏ kiểu app (thẻ sticker nổi, tự ẩn) — thay popup hệ thống (Alert iOS / ToastAndroid) cho các xác nhận
 * nhẹ như "Đã chuyển … sang Đã đến". Hiển thị bởi `AppToastHost` ở `app/_layout`. Không persist.
 */
export interface AppToast {
  message: string;
  /** Tên icon Ionicons; mặc định dấu tích */
  icon?: string;
  key: number;
}

interface AppToastState {
  toast: AppToast | null;
  show: (message: string, icon?: string) => void;
  hide: () => void;
}

let seq = 0;

export const useAppToastStore = create<AppToastState>((set) => ({
  toast: null,
  show: (message, icon) => set({ toast: { message, icon, key: ++seq } }),
  hide: () => set({ toast: null }),
}));

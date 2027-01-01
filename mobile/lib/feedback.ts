import { showToast } from '@/lib/notify';
import { useConfirmDialogStore, type ConfirmRequest } from '@/store/business/confirmDialogStore';
import { resolveErrorMessage } from '@/lib/errors/resolveErrorMessage';
import { t } from '@/lib/i18n';

interface ConfirmDestructiveOptions extends Pick<ConfirmRequest, 'tone' | 'art'> {
  title: string;
  message: string;
  /** Nhãn nút làm tiếp — VD "Xoá", "Chặn", "Bỏ nháp" */
  confirmLabel: string;
  onConfirm: () => void;
  cancelLabel?: string;
  /** Gọi khi người dùng huỷ (nút Huỷ, bấm ra ngoài, Back Android) */
  onCancel?: () => void;
}

/**
 * Hỏi lại trước thao tác Xoá / Đăng xuất / Bỏ…: bảng trượt chung của app (`ConfirmDialogHost` ở `app/_layout`, KHÔNG dùng
 * Alert hệ thống) với nút làm tiếp (đỏ, hoặc mực khi `tone: 'neutral'`) + nút huỷ. Không chặn luồng: kết quả trả qua `onConfirm` / `onCancel`.
 */
export function confirmDestructive({
  title,
  message,
  confirmLabel,
  onConfirm,
  cancelLabel = t('Huỷ'),
  onCancel,
  tone,
  art,
}: ConfirmDestructiveOptions): void {
  useConfirmDialogStore.getState().open({ title, message, confirmLabel, cancelLabel, onConfirm, onCancel, tone, art });
}

/** Bảng trượt chỉ báo tin, một nút "Đã hiểu" */
export function showNotice({ title, message, art }: Pick<ConfirmRequest, 'title' | 'message' | 'art'>): void {
  useConfirmDialogStore
    .getState()
    .open({ title, message, art, confirmLabel: t('Đã hiểu'), onConfirm: () => {}, tone: 'info' });
}

/** Bảng "Tính năng đang phát triển" cho mục đã có chỗ trên giao diện nhưng chưa làm. `featureName`: tên tính năng đã dịch. */
export function showComingSoon(featureName: string): void {
  showNotice({ title: t('Tính năng đang phát triển'), message: featureName, art: 'cone' });
}

/**
 * Chạy một thao tác bất đồng bộ từ UI: thành công → toast `successMessage` (nếu có);
 * lỗi → toast thông báo lỗi tiếng Việt (`resolveErrorMessage`). Trả kết quả, hoặc `undefined` khi lỗi.
 * Gọi `showToast` qua `@/lib/notify` (module riêng) để test theo dõi / mock được.
 */
export async function runWithToast<T>(
  task: () => Promise<T>,
  successMessage?: string,
  notify: (message: string) => void = showToast
): Promise<T | undefined> {
  try {
    const result = await task();
    if (successMessage) notify(successMessage);
    return result;
  } catch (error) {
    notify(resolveErrorMessage(error));
    return undefined;
  }
}

/**
 * Helper test cho hộp xác nhận phá huỷ (`confirmDestructive` → `confirmDialogStore` → `ConfirmDialogHost`).
 * Test màn đơn lẻ (không gắn `ConfirmDialogHost`) đọc / bấm thẳng qua store; test luồng (`renderApp` có host) có thể
 * bấm nút thật trên popup (`confirm-dialog-confirm` / `confirm-dialog-cancel`) hoặc dùng các hàm này.
 * Store được dọn trước mỗi test ở `testing/jestSetup.ts`.
 */
import { act } from '@testing-library/react-native';
import { useConfirmDialogStore, type ConfirmRequest } from '@/store/business/confirmDialogStore';

/** Hộp xác nhận đang mở (null = không có) */
export function currentConfirm(): ConfirmRequest | null {
  return useConfirmDialogStore.getState().request;
}

/** Đang mở hộp xác nhận với tiêu đề (và nội dung, nếu truyền) này; trả yêu cầu để kiểm tra thêm */
export function expectConfirm(title: string, message?: string): ConfirmRequest {
  const request = currentConfirm();
  if (!request) throw new Error(`Không có hộp xác nhận nào đang mở (chờ "${title}").`);
  if (request.title !== title || (message !== undefined && request.message !== message)) {
    throw new Error(
      `Hộp xác nhận đang mở là "${request.title}" / "${request.message}", không phải "${title}"${
        message !== undefined ? ` / "${message}"` : ''
      }.`
    );
  }
  return request;
}

/** Bấm nút của hộp xác nhận đang mở theo nhãn (nút đỏ hoặc nút huỷ) — chạy trong act (tác vụ bất đồng bộ thì chờ bằng waitFor) */
export function pressConfirm(label: string): void {
  const request = currentConfirm();
  if (!request) throw new Error(`Không có hộp xác nhận nào đang mở để bấm "${label}".`);
  if (label !== request.confirmLabel && label !== request.cancelLabel) {
    throw new Error(`Hộp "${request.title}" không có nút "${label}" (có: "${request.cancelLabel}", "${request.confirmLabel}").`);
  }
  act(() => {
    useConfirmDialogStore.getState().close();
    if (label === request.confirmLabel) request.onConfirm();
    else request.onCancel?.();
  });
}

/** Đóng hộp xác nhận đang mở mà không gọi callback (VD đặt lại giữa hai bước trong cùng test) */
export function clearConfirm(): void {
  act(() => {
    useConfirmDialogStore.getState().close();
  });
}

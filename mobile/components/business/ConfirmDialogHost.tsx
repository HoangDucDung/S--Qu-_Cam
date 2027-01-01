import React from 'react';
import { Popup } from '@/components/ui/Popup';
import { useConfirmDialogStore } from '@/store/business/confirmDialogStore';

/**
 * Lớp hộp xác nhận kiểu app — đặt MỘT lần ở `app/_layout`, sau `<Stack>`. Vẽ yêu cầu đang chờ của
 * `confirmDialogStore` bằng popup chung `Popup`: nút "Huỷ" (kem) + nút phá huỷ (đỏ). Bấm ra ngoài / Back = Huỷ.
 */
export function ConfirmDialogHost() {
  const request = useConfirmDialogStore((s) => s.request);
  const close = useConfirmDialogStore((s) => s.close);

  if (!request) return null;

  const cancel = () => {
    close();
    request.onCancel?.();
  };
  const confirm = () => {
    // Đóng trước rồi mới chạy: thao tác có thể điều hướng / mở hộp khác
    close();
    request.onConfirm();
  };

  return (
    <Popup
      key={request.key}
      visible
      onClose={cancel}
      dismissOnBackdrop
      title={request.title}
      message={request.message}
      actions={[
        { label: request.cancelLabel, onPress: cancel, testID: 'confirm-dialog-cancel' },
        { label: request.confirmLabel, onPress: confirm, variant: 'destructive', testID: 'confirm-dialog-confirm' },
      ]}
      testID="confirm-dialog"
    />
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigation, usePreventRemove } from 'expo-router';
import { ErrorMessage } from '@/constants/errorMessage';
import { confirmDestructive } from '@/lib/feedback';
import { t } from '@/lib/i18n';

/** Câu hỏi riêng của màn; bỏ trống → câu chung */
export interface DiscardCopy {
  title: string;
  message: string;
  confirmLabel: string;
}

/**
 * Hỏi xác nhận khi người dùng rời màn hình còn dữ liệu chưa lưu (Hiến pháp IV — discard).
 * Gọi `allowLeave()` ngay trước khi tự điều hướng sau khi lưu thành công.
 *
 * Dùng `usePreventRemove` (expo-router 58 không còn phát `beforeRemove` qua `addListener`).
 * KHÔNG được `dispatch` hành động rời màn khi màn còn đang chặn — sẽ kích lại chính callback
 * (vòng lặp vô hạn). Nên: tắt chặn bằng state → render lại → effect mới `dispatch` hành động chờ.
 * Nhờ vậy `allowLeave(); router.back()` trong cùng một lượt vẫn rời được, không hỏi.
 */
export function useConfirmDiscard(isDirty: boolean, copy?: DiscardCopy) {
  const navigation = useNavigation<{ dispatch: (action: object) => void }>();
  const allowLeaveRef = useRef(false);
  const [isLeaveAllowed, setLeaveAllowed] = useState(false);
  const pendingActionRef = useRef<object | null>(null);

  const leaveWith = useCallback((action: object) => {
    pendingActionRef.current = action;
    allowLeaveRef.current = true;
    setLeaveAllowed(true);
  }, []);

  usePreventRemove(isDirty && !isLeaveAllowed, ({ data }) => {
    if (allowLeaveRef.current) {
      leaveWith(data.action);
      return;
    }
    confirmDestructive({
      title: copy?.title ?? ErrorMessage.discard.title,
      message: copy?.message ?? ErrorMessage.discard.message,
      confirmLabel: copy?.confirmLabel ?? t('Bỏ thay đổi'),
      cancelLabel: t('Ở lại'),
      art: 'warn',
      onConfirm: () => leaveWith(data.action),
    });
  });

  // Đã tắt chặn ở lần render này → thực hiện hành động rời màn đang chờ
  useEffect(() => {
    if (!isLeaveAllowed || !pendingActionRef.current) return;
    const action = pendingActionRef.current;
    pendingActionRef.current = null;
    navigation.dispatch(action);
  }, [isLeaveAllowed, navigation]);

  const allowLeave = useCallback(() => {
    allowLeaveRef.current = true;
    setLeaveAllowed(true);
  }, []);

  return { allowLeave };
}

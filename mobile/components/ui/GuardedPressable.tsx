import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, type GestureResponderEvent, type PressableProps } from 'react-native';

/**
 * Handler đồng bộ (VD gọi `mutation.mutate`): khoá tối đa chừng này để cờ `busy` (isPending) kịp vẽ lại.
 * Nếu `busy` bật trong lúc đó → khoá tiếp tới khi `busy` tắt (API xong) rồi mở ngay.
 */
export const PRESS_COOLDOWN_MS = 500;

export interface GuardedPressableProps extends Omit<PressableProps, 'onPress'> {
  /**
   * Trả Promise (VD `() => runWithToast(...)`, `mutateAsync`) → khoá tới khi Promise xong.
   * Trả void → khoá `PRESS_COOLDOWN_MS`, hoặc tới khi `busy` bật rồi tắt.
   */
  onPress?: (event: GestureResponderEvent) => unknown;
  /** Đang gọi API từ nơi khác (VD `mutation.isPending`) → khoá nút */
  busy?: boolean;
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return typeof (value as PromiseLike<unknown> | null)?.then === 'function';
}

/**
 * `Pressable` chặn bấm liên tiếp (double tap) cho nút gọi API: khoá NGAY khi bấm (ref — trước cả lần vẽ lại),
 * trong lúc chạy thì `disabled` + `accessibilityState.busy`. Mọi nút gọi API dùng component này
 * (hoặc `Button`, đã dùng sẵn) — KHÔNG tự viết cờ chống bấm hai lần trong màn.
 */
export function GuardedPressable({ onPress, busy = false, disabled, accessibilityState, ...rest }: GuardedPressableProps) {
  const lockedRef = useRef(false);
  const mountedRef = useRef(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Đang khoá vì handler đồng bộ → chờ `busy` */
  const syncLockRef = useRef(false);
  const sawBusyRef = useRef(false);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const unlock = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    syncLockRef.current = false;
    sawBusyRef.current = false;
    lockedRef.current = false;
    if (mountedRef.current) setRunning(false);
  }, []);

  const handlePress = useCallback(
    (event: GestureResponderEvent) => {
      if (!onPress || lockedRef.current || busy || disabled) return;
      lockedRef.current = true;
      setRunning(true);
      let result: unknown;
      try {
        result = onPress(event);
      } catch (error) {
        unlock();
        throw error;
      }
      if (isThenable(result)) {
        result.then(unlock, unlock);
      } else {
        syncLockRef.current = true;
        timerRef.current = setTimeout(() => {
          // Hết thời gian chờ mà API vẫn chạy (busy) → giữ khoá, effect bên dưới mở khi busy tắt
          if (!sawBusyRef.current) unlock();
        }, PRESS_COOLDOWN_MS);
      }
    },
    [onPress, busy, disabled, unlock]
  );

  // Handler đồng bộ: busy bật → đánh dấu; busy tắt sau đó → API xong, mở khoá ngay
  useEffect(() => {
    if (!syncLockRef.current) return;
    if (busy) sawBusyRef.current = true;
    else if (sawBusyRef.current) unlock();
  }, [busy, unlock]);

  const isBusy = busy || running;
  return (
    <Pressable
      {...rest}
      onPress={handlePress}
      disabled={disabled === true || isBusy}
      accessibilityState={{ ...accessibilityState, disabled: disabled === true || isBusy, busy: isBusy }}
    />
  );
}

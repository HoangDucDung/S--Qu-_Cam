import React, { useContext, useEffect } from 'react';
import type { Ionicons } from '@expo/vector-icons';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { StickerToast } from '@/components/ui/StickerToast';
import { Spacing } from '@/design/tokens';
import { useAppToastStore } from '@/store/business/appToastStore';

/** Thời gian hiện thông báo trước khi tự ẩn */
export const APP_TOAST_DURATION_MS = 2600;

/** Lớp thông báo kiểu app — đặt MỘT lần ở `app/_layout`, sau `<Stack>` để nằm trên mọi màn */
export function AppToastHost() {
  const toast = useAppToastStore((s) => s.toast);
  const hide = useAppToastStore((s) => s.hide);
  const topInset = useContext(SafeAreaInsetsContext)?.top ?? 0;

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hide, APP_TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [toast, hide]);

  if (!toast) return null;
  return (
    <StickerToast
      key={toast.key}
      message={toast.message}
      icon={toast.icon as React.ComponentProps<typeof Ionicons>['name'] | undefined}
      top={topInset + Spacing[2]}
      onDismiss={hide}
    />
  );
}

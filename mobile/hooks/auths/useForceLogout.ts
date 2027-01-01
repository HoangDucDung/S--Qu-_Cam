import { useEffect } from 'react';
import { ToastAndroid, Platform, Alert } from 'react-native';
import { router } from 'expo-router';

import { registerForceLogoutHandler } from '@/lib/apiClient';
import { useAuthStore } from '@/store/auths/authStore';
import { useNewAccountNoticeStore } from '@/store/auths/newAccountNoticeStore';
import { t } from '@/lib/i18n';

/**
 * Đăng ký handler xử lý phiên hết hạn (401 sau khi refresh-token thất bại).
 *
 * Khi apiClient nhận 401 ở request đã xác thực và KHÔNG thể làm mới token
 * (không còn refresh token, hoặc refresh token đã hết hạn/bị thu hồi), nó gọi
 * handler này để:
 *   1. Xoá state đăng nhập (Zustand)
 *   2. Thông báo cho user
 *   3. Điều hướng về màn Login
 *
 * Mount MỘT lần ở `app/_layout.tsx`: người dùng có thể vào thẳng `/(tabs)` từ token đã lưu hoặc mở màn bất kỳ
 * bằng link sâu mà không đi qua màn Login, nên handler phải có sẵn ở mọi màn.
 */
export function useForceLogout(): void {
  const clearAuth = useAuthStore((s) => s.logout);

  useEffect(() => {
    registerForceLogoutHandler(() => {
      clearAuth();
      useNewAccountNoticeStore.getState().dismiss();
      const msg = t('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      if (Platform.OS === 'android') {
        ToastAndroid.show(msg, ToastAndroid.LONG);
      } else {
        Alert.alert(t('Hết phiên'), msg);
      }
      router.replace('/auth/login');
    });
  }, [clearAuth]);
}

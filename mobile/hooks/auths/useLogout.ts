import { useCallback, useState } from 'react';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { logout as logoutApi } from '@/lib/api/auths/auth';
import { useAuthStore } from '@/store/auths/authStore';
import { useNewAccountNoticeStore } from '@/store/auths/newAccountNoticeStore';

/**
 * Đăng xuất: báo máy chủ thu hồi refresh token (lỗi mạng vẫn xoá local), xoá phiên trong store
 * và cache dữ liệu máy chủ (không lộ sang tài khoản đăng nhập sau), rồi về màn Đăng nhập.
 */
export function useLogout() {
  const queryClient = useQueryClient();
  const { logout: clearAuth } = useAuthStore();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const logout = useCallback(async () => {
    setIsLoggingOut(true);
    // Dừng truy vấn đang chạy / tự làm mới để chúng không bắn request khi token đã xoá
    await queryClient.cancelQueries();
    try {
      await logoutApi(); // POST /auth/logout + clearTokens()
    } finally {
      // Rời màn đăng nhập TRƯỚC rồi mới xoá cache: màn cũ không vẽ lại / tải lại với dữ liệu rỗng
      router.replace('/auth/login');
      clearAuth();
      useNewAccountNoticeStore.getState().dismiss();
      queryClient.clear();
    }
  }, [clearAuth, queryClient]);

  return { logout, isLoggingOut };
}

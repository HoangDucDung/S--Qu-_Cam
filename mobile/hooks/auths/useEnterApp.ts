import { useCallback } from 'react';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/auths/authStore';
import { usePendingSignUpStore } from '@/store/auths/pendingSignUpStore';
import type { AuthResponse } from '@/types/auths/AuthResponse';

/**
 * Nơi DUY NHẤT đưa người dùng vào app sau khi đăng nhập / tạo tài khoản (token đã lưu). Không chờ hồ sơ: tên tạm lấy từ
 * phản hồi, `(tabs)/_layout` tự tải hồ sơ — hồ sơ lỗi vẫn vào được app.
 */
export function useEnterApp() {
  const queryClient = useQueryClient();
  return useCallback(
    (response: AuthResponse) => {
      // Phiên trước có thể kết thúc vì hết hạn (không qua Đăng xuất) → bỏ dữ liệu của người trước
      queryClient.clear();
      useAuthStore.getState().setAuth(true, {
        id: response.userId,
        username: '',
        displayName: response.fullName,
        avatarUrl: null,
        bio: null,
        isPublic: true,
        email: response.email,
        createdAt: '',
      });
      usePendingSignUpStore.getState().clear();
      // Bỏ hết màn đăng nhập khỏi lịch sử → nút quay lại không đưa về đó
      if (router.canDismiss()) router.dismissAll();
      router.replace('/(tabs)');
    },
    [queryClient]
  );
}

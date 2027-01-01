import { useCallback, useState } from 'react';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Alert, Platform } from 'react-native';
import { deleteMyAccount, getAppleLinkStatus } from '@/lib/api/business/business';
import { AppleSignInCanceledError, requestAppleAuthorizationCode } from '@/lib/auth/appleAuthentication';
import { t } from '@/lib/i18n';
import { clearTokens } from '@/lib/apiClient';
import { resolveErrorMessage } from '@/lib/errors/resolveErrorMessage';
import { showToast } from '@/lib/notify';
import { ErrorMessage } from '@/constants/errorMessage';
import { useAuthStore } from '@/store/auths/authStore';

/**
 * Xoá tài khoản (Hồ sơ → "Xoá tài khoản", đã hỏi xác nhận): DELETE /User xoá HẲN người dùng + dữ liệu ở máy chủ
 * (kể cả refresh token). Thành công → dọn phiên + cache trên máy rồi về màn Đăng nhập. Lỗi (mạng, máy chủ) → toast, GIỮ nguyên phiên để thử lại.
 */
export function useDeleteAccount() {
  const queryClient = useQueryClient();
  const { logout: clearAuth } = useAuthStore();
  const [isDeleting, setIsDeleting] = useState(false);

  const deleteAccount = useCallback(async () => {
    setIsDeleting(true);
    let manualRevocation = false;
    try {
      // Máy chủ cũ chưa có apple-status. Không để bước kiểm tra phụ chặn yêu cầu xoá đã xác nhận.
      const status = Platform.OS === 'ios' ? await getAppleLinkStatus().catch(() => undefined) : undefined;
      const code = status?.linked ? await requestAppleAuthorizationCode() : null;
      const result = await deleteMyAccount(code);
      manualRevocation = result?.appleRevocationRequired ?? status?.linked ?? false;
    } catch (error) {
      setIsDeleting(false);
      if (error instanceof AppleSignInCanceledError) return false;
      showToast(resolveErrorMessage(error));
      return false;
    }
    // Dừng truy vấn đang chạy để chúng không bắn request với tài khoản đã xoá
    await queryClient.cancelQueries();
    await clearTokens();
    // Rời màn đăng nhập TRƯỚC rồi mới xoá cache (giống Đăng xuất)
    router.replace('/auth/login');
    clearAuth();
    queryClient.clear();
    if (manualRevocation) {
      Alert.alert(t(ErrorMessage.profile.accountDeleted), t(ErrorMessage.profile.revokeAppleManually));
    } else {
      showToast(ErrorMessage.profile.accountDeleted);
    }
    return true;
  }, [clearAuth, queryClient]);

  return { deleteAccount, isDeleting };
}

import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';

import { POST_LOGIN_ROUTE } from '@/hooks/auths/useAuth';
import { verify2FALogin } from '@/lib/api/auths/auth';
import { fetchMyProfile } from '@/lib/api/business/business';
import { useAuthStore } from '@/store/auths/authStore';
import type { Verify2FALoginInput } from '@/types/auths/Verify2FALoginInput';

/** Bước 2 của đăng nhập 2 lớp: gửi mã trong email → lưu token (`verify2FALogin`), nạp hồ sơ rồi vào app */
export function useVerify2FALogin() {
  const setAuth = useAuthStore((s) => s.setAuth);
  return useMutation({
    mutationFn: async (input: Verify2FALoginInput) => {
      await verify2FALogin(input);
      return fetchMyProfile();
    },
    onSuccess: (user) => {
      setAuth(true, user);
      router.replace(POST_LOGIN_ROUTE);
    },
  });
}

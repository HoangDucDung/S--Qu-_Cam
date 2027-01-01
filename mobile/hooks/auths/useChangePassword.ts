import { useMutation, useQueryClient } from '@tanstack/react-query';
import { changePassword } from '@/lib/api/auths/auth';
import { PROFILE_KEYS } from '@/hooks/business/useProfile';

/** Đổi / đặt mật khẩu; xong làm mới hồ sơ (`hasPassword` có thể đổi từ false → true) */
export function useChangePassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: changePassword,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PROFILE_KEYS.myProfile }),
  });
}

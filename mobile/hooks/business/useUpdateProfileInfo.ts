import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateProfileInfo } from '@/lib/api/business/business';
import { PROFILE_KEYS } from './useProfile';

/** Lưu "Thông tin chung" (họ tên + số điện thoại) → cập nhật cache hồ sơ */
export function useUpdateProfileInfo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateProfileInfo,
    onSuccess: (profile) => {
      queryClient.setQueryData(PROFILE_KEYS.myProfile, profile);
      queryClient.invalidateQueries({ queryKey: PROFILE_KEYS.myProfile });
    },
  });
}

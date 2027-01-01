import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateProfileAvatar } from '@/lib/api/business/business';
import { PROFILE_KEYS } from './useProfile';

export function useUpdateAvatar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateProfileAvatar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PROFILE_KEYS.myProfile });
    },
  });
}

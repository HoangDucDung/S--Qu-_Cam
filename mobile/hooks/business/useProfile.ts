import { useQuery } from '@tanstack/react-query';
import { fetchMyProfile } from '@/lib/api/business/business';

export const PROFILE_KEYS = {
  myProfile: ['myProfile'] as const,
};

/** Hồ sơ ít đổi; mọi thay đổi trong app đều qua mutation đã invalidate key này */
const PROFILE_STALE_TIME = 5 * 60 * 1000;

interface UseProfileOptions {
  /** false → không tải (VD cổng đồng ý điều khoản khi chưa đăng nhập). Mặc định true */
  enabled?: boolean;
}

export function useProfile({ enabled = true }: UseProfileOptions = {}) {
  return useQuery({
    queryKey: PROFILE_KEYS.myProfile,
    queryFn: fetchMyProfile,
    staleTime: PROFILE_STALE_TIME,
    enabled,
  });
}

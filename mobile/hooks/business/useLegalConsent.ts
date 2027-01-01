import { useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { acceptLegal } from '@/lib/api/business/business';
import { hasErrorCode } from '@/lib/errors/resolveErrorMessage';
import { ErrorCode } from '@/constants/errorCode';
import { PROFILE_KEYS, useProfile } from '@/hooks/business/useProfile';
import type { UserProfile } from '@/types/auths/UserProfile';

/**
 * Trạng thái đồng ý văn bản pháp lý của người đang đăng nhập.
 *
 * CHỈ đọc cache hồ sơ (`enabled: false` — không tự gọi API): hồ sơ do `(tabs)/_layout` và các màn chính tải
 * (`GET /User` đã mang `legalVersion` / `legalAcceptedVersion` → không thêm request). Đăng xuất xoá cache → tự ẩn.
 * Không dựa vào `authStore.isAuthenticated` / `useHasSession` (không phản ánh phiên khôi phục / không cập nhật sau đăng nhập).
 *
 * - `needsConsent`: hồ sơ có `legalVersion` và phiên bản đã đồng ý khác. Chưa có hồ sơ / máy chủ cũ → false.
 * - `accept()`: gửi phiên bản hiện hành; thành công → ghi hồ sơ mới vào cache (cổng tự ẩn). 3131 (phiên bản vừa đổi) →
 *   tải lại hồ sơ rồi ném lại lỗi để màn báo.
 */
export function useLegalConsent() {
  const queryClient = useQueryClient();
  const { data } = useProfile({ enabled: false });

  const legalVersion = data?.legalVersion;
  const needsConsent = !!legalVersion && data?.legalAcceptedVersion !== legalVersion;

  const mutation = useMutation({
    mutationFn: (version: string) => acceptLegal(version),
    onSuccess: (updated: UserProfile) => {
      queryClient.setQueryData(PROFILE_KEYS.myProfile, updated);
    },
    onError: async (error) => {
      if (hasErrorCode(error, ErrorCode.business.legalVersionOutdated)) {
        await queryClient.invalidateQueries({ queryKey: PROFILE_KEYS.myProfile });
      }
    },
  });

  const { mutateAsync } = mutation;
  const accept = useCallback(async () => {
    if (!legalVersion) return;
    await mutateAsync(legalVersion);
  }, [legalVersion, mutateAsync]);

  return { needsConsent, legalVersion, accept, isAccepting: mutation.isPending };
}

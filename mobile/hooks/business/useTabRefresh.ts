import { useCallback, useRef } from 'react';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';

import { FUND_KEYS } from '@/hooks/business/fundKeys';
import { PROFILE_KEYS } from '@/hooks/business/useProfile';

/** Dữ liệu cần làm mới khi quay lại từng tab chính (tên route trong `app/(tabs)`) */
export const TAB_REFRESH_KEYS: Readonly<Record<string, readonly QueryKey[]>> = {
  index: [PROFILE_KEYS.myProfile, FUND_KEYS.list],
  profile: [PROFILE_KEYS.myProfile],
};

/**
 * Trả hàm `refreshTab(name)` — gọi khi một tab được focus: làm mới (invalidate → tải lại query đang hiển thị)
 * dữ liệu của tab đó. Lần focus ĐẦU của mỗi tab bỏ qua vì màn vừa mở đã tự tải.
 */
export function useTabRefresh(): (tabName: string) => void {
  const queryClient = useQueryClient();
  const seen = useRef(new Set<string>());

  return useCallback(
    (tabName: string) => {
      if (!seen.current.has(tabName)) {
        seen.current.add(tabName);
        return;
      }
      for (const queryKey of TAB_REFRESH_KEYS[tabName] ?? []) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
    [queryClient],
  );
}

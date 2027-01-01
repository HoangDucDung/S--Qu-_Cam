import { useEffect, useState } from 'react';
import { getAuthToken } from '@/lib/apiClient';

export type SessionStatus = 'loading' | 'authed' | 'guest';

/**
 * Có phiên đăng nhập lưu trên máy không — `app/index.tsx` dùng để khôi phục phiên khi mở app.
 * Dùng cho màn có thể được mở THẲNG bằng link sâu (bỏ qua `app/index.tsx`), VD link mời kết bạn
 *: `authStore.isAuthenticated` chỉ bật sau khi đăng nhập trong phiên này, không phản ánh token đã lưu.
 */
export function useHasSession(): SessionStatus {
  const [status, setStatus] = useState<SessionStatus>('loading');

  useEffect(() => {
    let mounted = true;
    void getAuthToken()
      .then((token) => {
        if (mounted) setStatus(token ? 'authed' : 'guest');
      })
      .catch(() => {
        if (mounted) setStatus('guest');
      });
    return () => {
      mounted = false;
    };
  }, []);

  return status;
}

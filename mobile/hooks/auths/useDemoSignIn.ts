import { useCallback } from 'react';
import { useEnterApp } from '@/hooks/auths/useEnterApp';
import { clearTokens } from '@/lib/apiClient';
import { startDemoSession } from '@/lib/dev/demoSession';

/** Vào app bằng dữ liệu giả, chỉ dùng ở bản phát triển (xem `lib/dev/demoSession.ts`) */
export function useDemoSignIn() {
  const enterApp = useEnterApp();
  return useCallback(async () => {
    // Phiên thật còn sót trên máy không được lẫn với chế độ thử
    await clearTokens();
    enterApp(startDemoSession(), 'google');
  }, [enterApp]);
}

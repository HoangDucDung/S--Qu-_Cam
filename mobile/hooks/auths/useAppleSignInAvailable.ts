import { useEffect, useState } from 'react';
import { isAppleSignInAvailable } from '@/lib/auth/appleAuthentication';

/**
 * Máy này có hiện nút "Đăng nhập với Apple" không — chỉ iOS 13+ có module native. Android luôn false
 * (chưa hỗ trợ Apple qua trình duyệt). Bắt đầu bằng false để không nháy nút trên máy không hỗ trợ.
 */
export function useAppleSignInAvailable(): boolean {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    void isAppleSignInAvailable().then((value) => {
      if (active) setAvailable(value);
    });
    return () => {
      active = false;
    };
  }, []);

  return available;
}

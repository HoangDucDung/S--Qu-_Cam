import { useEffect, useRef } from 'react';
import { router } from 'expo-router';
import { ErrorCode } from '@/constants/errorCode';
import { useSocialSignIn } from '@/hooks/auths/useSocialSignIn';
import { getAuthToken } from '@/lib/apiClient';
import { takeAppleReturn } from '@/lib/auth/appleWebSignIn';
import { returnToSignIn, type SignInNotice } from '@/lib/auth/signInNavigation';
import { hasErrorCode } from '@/lib/errors/resolveErrorMessage';

/** Hoàn tất đăng nhập Apple trên Android khi trình duyệt trả người dùng về app. Chạy một lần khi mở màn `auth/apple`. */
export function useAppleReturn(): void {
  const { completeSignIn } = useSocialSignIn();
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    /** Đang có phiên (link lạ mở app của người đã đăng nhập) → vào app, không đá ra màn đăng nhập */
    const leave = async (notice?: SignInNotice) => {
      if (await getAuthToken()) router.replace('/(tabs)');
      else returnToSignIn(notice);
    };

    void (async () => {
      try {
        const result = await takeAppleReturn();
        if (result.type === 'success') await completeSignIn(result.credential, { replace: true });
        else if (result.type === 'canceled') await leave();
        else await leave(result.type === 'failed' ? 'apple-failed' : 'apple-retry');
      } catch (error) {
        returnToSignIn(hasErrorCode(error, ErrorCode.auth.accountSuspended) ? 'suspended' : 'apple-failed');
      }
    })();
  }, [completeSignIn]);
}

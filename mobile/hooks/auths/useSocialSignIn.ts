import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useEnterApp } from '@/hooks/auths/useEnterApp';
import { loginWithApple, loginWithGoogle } from '@/lib/api/auths/auth';
import { signInWithApple } from '@/lib/auth/appleAuthentication';
import { startAppleWebSignIn } from '@/lib/auth/appleWebSignIn';
import { signInWithGoogle } from '@/lib/auth/googleAuthentication';
import { resolveSignInError, type SignInErrorView } from '@/lib/errors/resolveSignInError';
import type { AuthProvider } from '@/types/auths/AuthProvider';
import type { AuthResponse } from '@/types/auths/AuthResponse';
import type { ProviderCredential } from '@/types/auths/ProviderCredential';

/** Gọi `login/*` theo nhà cung cấp */
export function loginWithCredential(credential: ProviderCredential): Promise<AuthResponse> {
  return credential.provider === 'google' ? loginWithGoogle(credential) : loginWithApple(credential);
}

/** null = người dùng huỷ, hoặc (Apple trên Android) đã chuyển sang trình duyệt và kết quả sẽ quay về qua `auth/apple` */
async function requestCredential(provider: AuthProvider): Promise<ProviderCredential | null> {
  if (provider === 'google') return signInWithGoogle();
  if (Platform.OS === 'ios') return signInWithApple();
  await startAppleWebSignIn();
  return null;
}

/**
 * Đăng nhập bằng Google / Apple, một luồng cho người mới và người cũ: máy chủ tạo tài khoản khi chưa có, rồi vào thẳng app
 * (có báo "tài khoản mới" khi `isNewAccount`). Người dùng huỷ → im lặng. Lỗi → `error`, hiện ngay trên màn.
 */
export function useSocialSignIn() {
  const enterApp = useEnterApp();
  const [pendingProvider, setPendingProvider] = useState<AuthProvider | null>(null);
  const [error, setError] = useState<SignInErrorView | null>(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  /** Đổi credential lấy phiên rồi vào app (`enterApp` thay mọi màn đăng nhập, kể cả màn chờ Apple) */
  const completeSignIn = useCallback(
    async (credential: ProviderCredential) => {
      enterApp(await loginWithCredential(credential), credential.provider);
    },
    [enterApp]
  );

  const signIn = useCallback(
    async (provider: AuthProvider) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setError(null);
      setPendingProvider(provider);
      try {
        const credential = await requestCredential(provider);
        if (credential) await completeSignIn(credential);
      } catch (cause) {
        if (mountedRef.current) setError(resolveSignInError(cause, provider));
      } finally {
        busyRef.current = false;
        if (mountedRef.current) setPendingProvider(null);
      }
    },
    [completeSignIn]
  );

  return { signIn, completeSignIn, pendingProvider, error };
}

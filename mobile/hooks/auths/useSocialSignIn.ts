import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import { FULL_NAME_MAX_LENGTH } from '@/constants/fieldLimits';
import { LEGAL_VERSION } from '@/constants/legalDocuments';
import { useEnterApp } from '@/hooks/auths/useEnterApp';
import { loginWithApple, loginWithGoogle } from '@/lib/api/auths/auth';
import { signInWithApple } from '@/lib/auth/appleAuthentication';
import { startAppleWebSignIn } from '@/lib/auth/appleWebSignIn';
import { signInWithGoogle } from '@/lib/auth/googleAuthentication';
import { resolveSignInError, type SignInErrorView } from '@/lib/errors/resolveSignInError';
import { usePendingSignUpStore } from '@/store/auths/pendingSignUpStore';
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
 * Đăng nhập bằng Google / Apple: đã có tài khoản → vào app; chưa có → mở màn xác nhận (chưa tạo gì).
 * Người dùng huỷ → im lặng. Lỗi → `error`, hiện ngay trên màn.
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

  /** Đổi credential lấy phiên rồi chuyển màn. `replace`: thay màn hiện tại (màn chờ) thay vì chồng lên. */
  const completeSignIn = useCallback(
    async (credential: ProviderCredential, { replace = false }: { replace?: boolean } = {}) => {
      const response = await loginWithCredential(credential);
      if (!response.requiresRegistration) {
        enterApp(response);
        return;
      }
      const appleName = credential.provider === 'apple' ? credential.fullName : null;
      usePendingSignUpStore.getState().set({
        credential,
        suggestedName: (response.fullName.trim() || appleName || '').slice(0, FULL_NAME_MAX_LENGTH).trim(),
        email: response.email,
        legalVersion: response.legalVersion || LEGAL_VERSION,
      });
      if (replace) router.replace('/auth/confirm-account');
      else router.push('/auth/confirm-account');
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

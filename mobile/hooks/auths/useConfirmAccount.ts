import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorCode } from '@/constants/errorCode';
import { useEnterApp } from '@/hooks/auths/useEnterApp';
import { loginWithCredential } from '@/hooks/auths/useSocialSignIn';
import { registerWithApple, registerWithGoogle } from '@/lib/api/auths/auth';
import { returnToSignIn } from '@/lib/auth/signInNavigation';
import { hasErrorCode } from '@/lib/errors/resolveErrorMessage';
import { resolveSignInError, type SignInErrorView } from '@/lib/errors/resolveSignInError';
import { validateConfirmAccount, type ConfirmAccountErrors } from '@/lib/format/confirmAccountForm';
import { usePendingSignUpStore, type PendingSignUp } from '@/store/auths/pendingSignUpStore';
import type { AuthResponse } from '@/types/auths/AuthResponse';

function register({ credential, legalVersion }: PendingSignUp, fullName: string): Promise<AuthResponse> {
  const account = { fullName, acceptedLegalVersion: legalVersion };
  return credential.provider === 'google'
    ? registerWithGoogle({ token: credential.token, ...account })
    : registerWithApple({ identityToken: credential.identityToken, nonce: credential.nonce, ...account });
}

/**
 * Form "Tạo tài khoản mới". Thông tin đang chờ được giữ trong màn từ lúc mở; rời màn bằng bất kỳ cách nào (nút, Back,
 * vuốt) → xoá khỏi store. `pending = null` nghĩa là mở thẳng màn này, không có gì để xác nhận.
 */
export function useConfirmAccount() {
  const enterApp = useEnterApp();
  const [pending, setPending] = useState(() => usePendingSignUpStore.getState().pending);
  const [fullName, setFullNameValue] = useState(pending?.suggestedName ?? '');
  const [acceptedTerms, setAcceptedTermsValue] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<ConfirmAccountErrors>({});
  const [error, setError] = useState<SignInErrorView | null>(null);
  /** Điều khoản vừa đổi — báo tới khi người dùng đồng ý lại */
  const [termsChanged, setTermsChanged] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      usePendingSignUpStore.getState().clear();
    };
  }, []);

  const setFullName = useCallback((value: string) => {
    setFullNameValue(value);
    setFieldErrors(({ fullName: _cleared, ...rest }) => rest);
  }, []);
  const setAcceptedTerms = useCallback((value: boolean) => {
    setAcceptedTermsValue(value);
    if (value) setTermsChanged(false);
    setFieldErrors(({ acceptedTerms: _cleared, ...rest }) => rest);
  }, []);

  /** Điều khoản vừa đổi: hỏi lại máy chủ phiên bản mới (cùng token), bỏ dấu đồng ý để người dùng đọc và chọn lại */
  const askTermsAgain = async (current: PendingSignUp) => {
    const response = await loginWithCredential(current.credential);
    if (!response.requiresRegistration) {
      enterApp(response);
      return;
    }
    if (!mountedRef.current) return;
    setPending({ ...current, legalVersion: response.legalVersion || current.legalVersion });
    setAcceptedTermsValue(false);
    setTermsChanged(true);
  };

  const showError = (cause: unknown, current: PendingSignUp) => {
    if (!mountedRef.current) return;
    if (hasErrorCode(cause, ErrorCode.auth.invalidToken)) returnToSignIn('expired');
    else if (hasErrorCode(cause, ErrorCode.auth.accountSuspended)) returnToSignIn('suspended');
    else setError(resolveSignInError(cause, current.credential.provider));
  };

  const submit = async () => {
    if (!pending) return;
    const errors = validateConfirmAccount({ fullName, acceptedTerms });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setError(null);
    setTermsChanged(false);
    setIsSubmitting(true);
    try {
      const response = await register(pending, fullName.trim());
      // Đã rời màn trong lúc chờ: tài khoản đã tạo và phiên đã lưu → vẫn vào app
      enterApp(response);
    } catch (cause) {
      if (hasErrorCode(cause, ErrorCode.business.legalVersionOutdated)) {
        await askTermsAgain(pending).catch((retryCause: unknown) => showError(retryCause, pending));
      } else {
        showError(cause, pending);
      }
    } finally {
      if (mountedRef.current) setIsSubmitting(false);
    }
  };

  return {
    pending,
    fullName,
    setFullName,
    acceptedTerms,
    setAcceptedTerms,
    fieldErrors,
    error,
    termsChanged,
    isSubmitting,
    submit,
    cancel: () => returnToSignIn(),
  };
}

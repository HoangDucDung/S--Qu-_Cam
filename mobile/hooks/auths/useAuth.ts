import { useState, useEffect } from 'react';
import { ToastAndroid, Platform, Alert } from 'react-native';
import { router } from 'expo-router';
import { useIsMutating, useMutation } from '@tanstack/react-query';
import { login, register, loginWithGoogle, loginWithApple, verifyEmail, resendVerificationEmail } from '@/lib/api/auths/auth';
import { fetchMyProfile } from '@/lib/api/business/business';
import { registerForceLogoutHandler } from '@/lib/apiClient';
import { useAuthStore } from '@/store/auths/authStore';
import { useLogout } from '@/hooks/auths/useLogout';
import { ApiError } from '@/types/ApiError';
import { LoginInput } from '@/types/auths/LoginInput';
import { RegisterInput } from '@/types/auths/RegisterInput';
import { LoginGoogleInput } from '@/types/auths/LoginGoogleInput';
import type { LoginAppleInput } from '@/types/auths/LoginAppleInput';
import { VerifyEmailInput } from '@/types/auths/VerifyEmailInput';
import { resolveErrorMessage } from '@/lib/errors/resolveErrorMessage';
import { t } from '@/lib/i18n';
import { LEGAL_VERSION } from '@/constants/legalDocuments';

/** Màn mở sau khi đăng nhập thành công */
export const POST_LOGIN_ROUTE = '/(tabs)';

/**
 * Hook service cho Auth: Xử lý logic đăng nhập, đăng ký, lưu state và routing.
 * Giúp component UI (View) chỉ cần gọi hàm và hiển thị dữ liệu (phân tách API/Service layer).
 */
export function useAuth() {
  const { setAuth, logout: clearAuth } = useAuthStore();
  const { logout } = useLogout();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Đăng ký force logout handler một lần khi hook mount.
  // apiClient sẽ gọi callback này khi refresh token thất bại.
  useEffect(() => {
    registerForceLogoutHandler(() => {
      clearAuth();
      const msg = t('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      if (Platform.OS === 'android') {
        ToastAndroid.show(msg, ToastAndroid.LONG);
      } else {
        Alert.alert(t('Hết phiên'), msg);
      }
      router.replace('/auth/login');
    });
  }, []);

  const handleError = (error: unknown, prefix: string) => {
    // 1. Console.log chi tiết object lỗi
    console.log(`[${prefix}] API Error Object:`, error);
    if (error instanceof ApiError) {
      console.log(`[${prefix}] ApiError Details:`, JSON.stringify(error, null, 2));
    }

    // 2. Resolve câu lỗi
    const msg = resolveErrorMessage(error);
    setErrorMessage(msg);

    // 3. Show Toast trên Android (hiển thị mặc định ở dưới)
    if (Platform.OS === 'android') {
      ToastAndroid.show(msg, ToastAndroid.LONG);
    } else {
      Alert.alert(t('Lỗi'), msg);
    }
  };

  // Mutation cho Login
  const loginMutation = useMutation({
    mutationFn: async (input: LoginInput) => {
      // 1. Gọi API đăng nhập (API service tự lưu token)
      const result = await login(input);

      // 2. Nếu cần 2FA, dừng luồng để chuyển màn hình
      if (result.requiresTwoFactor) {
        // Ô đăng nhập nhận cả tên người dùng — bước 2 cần đúng email (máy chủ trả kèm)
        return { requiresTwoFactor: true, email: result.email || input.email };
      }

      // 3. Lấy thông tin user
      const user = await fetchMyProfile();
      return { requiresTwoFactor: false, user };
    },
    onSuccess: (data) => {
      if (data.requiresTwoFactor) {
        router.replace({
          pathname: '/auth/verify-2fa',
          params: { email: data.email },
        });
      } else if (data.user) {
        setAuth(true, data.user);
        router.replace(POST_LOGIN_ROUTE);
      }
    },
    onError: (error) => {
      handleError(error, 'Login');
    },
  });

  // Mutation cho Register
  const registerMutation = useMutation({
    mutationFn: async (input: RegisterInput) => {
      // người dùng đồng ý ở dòng đồng ý màn Đăng ký → máy chủ lưu phiên bản khi tạo tài khoản
      await register({ ...input, acceptedLegalVersion: LEGAL_VERSION });
      // Thay vì lấy profile và đăng nhập ngay, chuyển qua xác thực email
      return { email: input.email };
    },
    onSuccess: (data) => {
      // Chuyển hướng sang trang xác thực email, truyền theo tham số email
      router.replace({
        pathname: '/auth/verify-email',
        params: { email: data.email },
      });
    },
    onError: (error) => {
      handleError(error, 'Register');
    },
  });

  // Mutation cho Verify Email — xác thực xong đăng nhập luôn (backend cấp token);
  // tài khoản bật 2FA không có token → về màn Đăng nhập như cũ
  const verifyEmailMutation = useMutation({
    mutationFn: async (input: VerifyEmailInput) => {
      const result = await verifyEmail(input);
      if (!result.accessToken) return { user: null };
      const user = await fetchMyProfile();
      return { user };
    },
    onSuccess: ({ user }) => {
      if (Platform.OS === 'android') {
        ToastAndroid.show(t('Xác thực email thành công!'), ToastAndroid.SHORT);
      }
      if (user) {
        setAuth(true, user);
        router.replace(POST_LOGIN_ROUTE);
      } else {
        router.replace('/auth/login');
      }
    },
    onError: (error) => {
      handleError(error, 'VerifyEmail');
    },
  });

  // Mutation cho Resend OTP
  const resendOtpMutation = useMutation({
    mutationFn: async (email: string) => {
      await resendVerificationEmail(email);
    },
    onSuccess: () => {
      if (Platform.OS === 'android') {
        ToastAndroid.show(t('Mã OTP mới đã được gửi!'), ToastAndroid.SHORT);
      } else {
        Alert.alert(t('Thành công'), t('Mã OTP mới đã được gửi đến email của bạn.'));
      }
    },
    onError: (error) => {
      handleError(error, 'ResendOTP');
    },
  });

  // Các nút đăng nhập gọi useAuth riêng, màn hình cần biết khi một trong hai đang chờ API.
  const isSocialLoading = useIsMutating({ mutationKey: ['auth', 'social'] }) > 0;

  // Mutation cho Google Login
  const googleLoginMutation = useMutation({
    mutationKey: ['auth', 'social', 'google'],
    mutationFn: async (input: LoginGoogleInput) => {
      // chỉ dùng khi Google tạo tài khoản mới (máy chủ bỏ qua với tài khoản có sẵn)
      await loginWithGoogle({ ...input, acceptedLegalVersion: LEGAL_VERSION });
      const user = await fetchMyProfile();
      return user;
    },
    onSuccess: (user) => {
      setAuth(true, user);
      router.replace(POST_LOGIN_ROUTE);
    },
    onError: (error) => {
      handleError(error, 'GoogleLogin');
    },
  });

  // Mutation cho Apple Login — cùng luồng Google: máy chủ kiểm token, chưa có tài khoản thì tạo
  const appleLoginMutation = useMutation({
    mutationKey: ['auth', 'social', 'apple'],
    mutationFn: async (input: LoginAppleInput) => {
      await loginWithApple({ ...input, acceptedLegalVersion: LEGAL_VERSION });
      return fetchMyProfile();
    },
    onSuccess: (user) => {
      setAuth(true, user);
      router.replace(POST_LOGIN_ROUTE);
    },
    onError: (error) => {
      handleError(error, 'AppleLogin');
    },
  });

  return {
    // Trạng thái chung
    isLoading: loginMutation.isPending || registerMutation.isPending || isSocialLoading,
    isSocialLoading,
    isGoogleLoading: googleLoginMutation.isPending,
    isAppleLoading: appleLoginMutation.isPending,
    isVerifying: verifyEmailMutation.isPending,
    isResending: resendOtpMutation.isPending,
    errorMessage,
    setErrorMessage,

    // Actions
    login: (input: LoginInput) => {
      setErrorMessage(null);
      loginMutation.mutate(input);
    },
    register: (input: RegisterInput) => {
      setErrorMessage(null);
      registerMutation.mutate(input);
    },
    verifyEmail: (input: VerifyEmailInput) => {
      setErrorMessage(null);
      verifyEmailMutation.mutate(input);
    },
    resendOtp: (email: string) => {
      setErrorMessage(null);
      resendOtpMutation.mutate(email);
    },
    googleLogin: (token: string) => {
      setErrorMessage(null);
      googleLoginMutation.mutate({ token });
    },
    appleLogin: (input: Omit<LoginAppleInput, 'acceptedLegalVersion'>) => {
      setErrorMessage(null);
      appleLoginMutation.mutate(input);
    },
    logout, // useLogout: thu hồi token, xoá phiên + cache, về Đăng nhập
  };
}

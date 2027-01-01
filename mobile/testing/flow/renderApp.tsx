/**
 * Dựng TOÀN BỘ ứng dụng trong Jest bằng `renderRouter` của expo-router: điều hướng thật,
 * các màn trong `app/` thật, hook/store/apiClient thật — chỉ backend là fake (fakeBackend.ts).
 *
 * Root layout thật (`app/_layout.tsx`) giữ một QueryClient cấp module và chờ font; để mỗi test
 * có cache sạch, ở đây dùng root layout tương đương với QueryClient mới mỗi lần render.
 * Root layout thật được kiểm thử riêng ở `__tests__/flows/rootLayout.flow.test.tsx`.
 */
import React, { useState } from 'react';
import { Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppToastHost } from '@/components/business/AppToastHost';
import { ConfirmDialogHost } from '@/components/business/ConfirmDialogHost';
import { LegalConsentGate } from '@/components/business/LegalConsentGate';
import { LegalDocumentSheet } from '@/components/business/LegalDocumentSheet';
import { useForceLogout } from '@/hooks/auths/useForceLogout';

function TestRootLayout() {
  useForceLogout();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, refetchOnWindowFocus: false },
          mutations: { retry: false },
        },
      })
  );
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <Stack screenOptions={{ headerShown: false }} />
        <AppToastHost />
        <ConfirmDialogHost />
        <LegalConsentGate />
        <LegalDocumentSheet />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

/** Bản đồ route giống hệt cây thư mục `app/` */
function appRoutes() {
  return {
    _layout: TestRootLayout,
    index: require('@/app/index').default,
    'auth/login': require('@/app/auth/login').default,
    'auth/register': require('@/app/auth/register').default,
    'auth/verify-email': require('@/app/auth/verify-email').default,
    'auth/verify-2fa': require('@/app/auth/verify-2fa').default,
    'auth/forgot-password': require('@/app/auth/forgot-password').default,
    '(tabs)/_layout': require('@/app/(tabs)/_layout').default,
    '(tabs)/index': require('@/app/(tabs)/index').default,
    '(tabs)/profile': require('@/app/(tabs)/profile').default,
    'profile-info': require('@/app/profile-info').default,
  };
}

export function renderApp(initialUrl = '/') {
  return renderRouter(appRoutes(), { initialUrl });
}

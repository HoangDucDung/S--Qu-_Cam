/**
 * Unit Test: useAuth — Google Login mutation
 *
 * Mock toàn bộ API/store/router để test logic thuần túy.
 * File .tsx vì wrapper component dùng JSX.
 */
import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// ——— Mocks ———
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('@/lib/apiClient', () => ({
  registerForceLogoutHandler: jest.fn(),
}));

jest.mock('@/lib/api/auths/auth', () => ({
  login: jest.fn(),
  register: jest.fn(),
  loginWithGoogle: jest.fn(),
  logout: jest.fn(),
}));

jest.mock('@/lib/api/business/business', () => ({
  fetchMyProfile: jest.fn(),
}));

const mockSetAuth = jest.fn();
jest.mock('@/store/auths/authStore', () => ({
  useAuthStore: () => ({
    setAuth: mockSetAuth,
    logout: jest.fn(),
  }),
}));

const mockRouterReplace = jest.fn();
jest.mock('expo-router', () => ({
  // Gọi qua hàm: factory chạy trước khi `mockRouterReplace` được khởi tạo (import được hoist)
  router: { replace: (...args: unknown[]) => mockRouterReplace(...args), push: jest.fn() },
}));

// ——— Imports sau mock ———
import { useAuth } from '@/hooks/auths/useAuth';
import { loginWithGoogle } from '@/lib/api/auths/auth';
import { fetchMyProfile } from '@/lib/api/business/business';
import { LEGAL_VERSION } from '@/constants/legalDocuments';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useAuth - googleLogin', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('gọi loginWithGoogle với đúng payload { token, acceptedLegalVersion }', async () => {
    (loginWithGoogle as jest.Mock).mockResolvedValueOnce({ token: 'jwt-abc' });
    (fetchMyProfile as jest.Mock).mockResolvedValueOnce({ id: '1', email: 'test@gmail.com' });

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.googleLogin('google-id-token-xyz');
    });

    await waitFor(() =>
      expect(loginWithGoogle).toHaveBeenCalledWith({ token: 'google-id-token-xyz', acceptedLegalVersion: LEGAL_VERSION })
    );
  });

  it('setAuth được gọi với user sau khi googleLogin thành công', async () => {
    const mockUser = { id: '1', email: 'test@gmail.com' };
    (loginWithGoogle as jest.Mock).mockResolvedValueOnce({ token: 'jwt-abc' });
    (fetchMyProfile as jest.Mock).mockResolvedValueOnce(mockUser);

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.googleLogin('token-ok');
    });

    await waitFor(() => expect(mockSetAuth).toHaveBeenCalledWith(true, mockUser));
  });

  it('set errorMessage khi loginWithGoogle thất bại', async () => {
    (loginWithGoogle as jest.Mock).mockRejectedValueOnce(new Error('Token không hợp lệ'));

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.googleLogin('bad-token');
    });

    await waitFor(() => expect(result.current.errorMessage).toBeTruthy());
  });

  it('fetchMyProfile được gọi sau khi loginWithGoogle thành công', async () => {
    (loginWithGoogle as jest.Mock).mockResolvedValueOnce({ token: 'jwt-abc' });
    (fetchMyProfile as jest.Mock).mockResolvedValueOnce({ id: '1', email: 'test@gmail.com' });

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.googleLogin('token');
    });

    await waitFor(() => expect(fetchMyProfile).toHaveBeenCalledTimes(1));
  });
});

describe('useAuth - điều hướng sau đăng nhập', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('thành công → về Trang chủ', async () => {
    (loginWithGoogle as jest.Mock).mockResolvedValueOnce({ token: 'jwt' });
    (fetchMyProfile as jest.Mock).mockResolvedValueOnce({ id: '1', email: 'a@b.vn' });

    const { result } = renderHook(() => useAuth(), { wrapper: createWrapper() });
    act(() => {
      result.current.googleLogin('token-ok');
    });

    await waitFor(() => expect(mockRouterReplace).toHaveBeenCalledWith('/(tabs)'));
  });
});

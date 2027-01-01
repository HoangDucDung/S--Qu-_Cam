/**
 * useForgotPassword — gọi đúng endpoint / body của Auth API, báo lỗi qua mutation
 */
import React from 'react';
import { renderHook, act } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const mockPost = jest.fn();
jest.mock('@/lib/apiClient', () => ({
  authApi: { post: (...args: unknown[]) => mockPost(...args) },
  setTokens: jest.fn(),
  getRefreshToken: jest.fn(),
  clearTokens: jest.fn(),
}));

import { useForgotPassword } from '@/hooks/auths/useForgotPassword';
import { ApiError } from '@/types/ApiError';
import { ErrorCode } from '@/constants/errorCode';

function setup() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useForgotPassword(), { wrapper });
}

beforeEach(() => mockPost.mockReset());

describe('useForgotPassword', () => {
  it('request → POST /auth/forgot-password với { email }', async () => {
    mockPost.mockResolvedValue({ message: 'ok' });
    const { result } = setup();

    await act(() => result.current.request.mutateAsync('an@soquy.example'));

    expect(mockPost).toHaveBeenCalledWith('/auth/forgot-password', { email: 'an@soquy.example' });
  });

  it('verify → POST /auth/forgot-password/verify với { email, code }', async () => {
    mockPost.mockResolvedValue({ message: 'ok' });
    const { result } = setup();

    await act(() => result.current.verify.mutateAsync({ email: 'an@soquy.example', code: '123456' }));

    expect(mockPost).toHaveBeenCalledWith('/auth/forgot-password/verify', { email: 'an@soquy.example', code: '123456' });
  });

  it('verify lỗi 1022 → mutateAsync ném ApiError mang mã', async () => {
    mockPost.mockRejectedValue(new ApiError(422, ErrorCode.auth.passwordResetCodeInvalid, 'sai'));
    const { result } = setup();

    let caught: unknown;
    await act(async () => {
      try {
        await result.current.verify.mutateAsync({ email: 'an@soquy.example', code: '000000' });
      } catch (e) {
        caught = e;
      }
    });

    expect(caught).toBeInstanceOf(ApiError);
    expect((caught as ApiError).errorCode).toBe(1022);
  });
});

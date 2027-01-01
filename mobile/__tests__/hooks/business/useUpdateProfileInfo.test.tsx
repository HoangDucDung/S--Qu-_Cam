import React from 'react';
import { renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useUpdateProfileInfo } from '@/hooks/business/useUpdateProfileInfo';
import { PROFILE_KEYS } from '@/hooks/business/useProfile';
import { updateProfileInfo } from '@/lib/api/business/business';

jest.mock('@/lib/api/business/business', () => ({
  updateProfileInfo: jest.fn(),
}));

function setup() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, ...renderHook(() => useUpdateProfileInfo(), { wrapper }) };
}

describe('useUpdateProfileInfo', () => {
  beforeEach(() => jest.clearAllMocks());

  it('gửi họ tên + số điện thoại, ghi hồ sơ mới vào cache', async () => {
    const saved = { id: '1', displayName: 'Nguyễn An', phoneNumber: '0912345678' };
    (updateProfileInfo as jest.Mock).mockResolvedValueOnce(saved);
    const { result, queryClient } = setup();

    result.current.mutate({ fullName: 'Nguyễn An', phoneNumber: '0912345678' });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(updateProfileInfo).toHaveBeenCalledWith({ fullName: 'Nguyễn An', phoneNumber: '0912345678' }, expect.any(Object));
    expect(queryClient.getQueryData(PROFILE_KEYS.myProfile)).toEqual(saved);
  });

  it('lỗi → isError, giữ lỗi', async () => {
    const error = new Error('Số điện thoại đã được tài khoản khác sử dụng.');
    (updateProfileInfo as jest.Mock).mockRejectedValueOnce(error);
    const { result } = setup();

    result.current.mutate({ fullName: 'An', phoneNumber: null });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBe(error);
  });
});

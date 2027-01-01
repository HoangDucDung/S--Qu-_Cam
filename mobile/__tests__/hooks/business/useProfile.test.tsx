import React from 'react';
import { renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useProfile } from '@/hooks/business/useProfile';
import { fetchMyProfile } from '@/lib/api/business/business';

jest.mock('@/lib/api/business/business', () => ({
  fetchMyProfile: jest.fn(),
}));

const profile = {
  id: '1',
  username: 'lucifer',
  displayName: 'Tran Lucifer',
  email: 'a@b.c',
  avatarUrl: null,
  bio: null,
  isPublic: true,
  createdAt: '2026-01-01T00:00:00Z',
  phoneNumber: null,
};

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  return Wrapper;
}

describe('useProfile', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('đang tải rồi trả về dữ liệu hồ sơ', async () => {
    (fetchMyProfile as jest.Mock).mockResolvedValueOnce(profile);

    const { result } = renderHook(() => useProfile(), { wrapper: createWrapper() });

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(profile);
  });

  it('lỗi API → isError và giữ error', async () => {
    const error = new Error('boom');
    (fetchMyProfile as jest.Mock).mockRejectedValueOnce(error);

    const { result } = renderHook(() => useProfile(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toEqual(error);
  });

  it('dùng lại cache trong staleTime — không fetch lần 2 khi mount lại', async () => {
    (fetchMyProfile as jest.Mock).mockResolvedValue(profile);
    const wrapper = createWrapper();

    const first = renderHook(() => useProfile(), { wrapper });
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true));
    first.unmount();

    const second = renderHook(() => useProfile(), { wrapper });
    expect(second.result.current.data).toEqual(profile);
    await waitFor(() => expect(second.result.current.isFetching).toBe(false));
    expect(fetchMyProfile).toHaveBeenCalledTimes(1);
  });
});

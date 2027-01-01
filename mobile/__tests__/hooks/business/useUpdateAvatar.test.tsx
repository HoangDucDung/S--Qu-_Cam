import React from 'react';
import { renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useUpdateAvatar } from '@/hooks/business/useUpdateAvatar';
import { updateProfileAvatar } from '@/lib/api/business/business';

jest.mock('@/lib/api/business/business', () => ({
  updateProfileAvatar: jest.fn(),
}));

function wrapper({ children }: { children: React.ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}

describe('useUpdateAvatar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calls updateProfileAvatar with FormData on mutate', async () => {
    (updateProfileAvatar as jest.Mock).mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useUpdateAvatar(), { wrapper });

    const formData = new FormData();
    formData.append('Avatar', {
      uri: 'file://test.jpg',
      name: 'test.jpg',
      type: 'image/jpeg',
    } as any);

    result.current.mutate(formData);

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(updateProfileAvatar).toHaveBeenCalledWith(formData, expect.any(Object));
  });

  it('handles error on mutate', async () => {
    const error = new Error('Upload failed');
    (updateProfileAvatar as jest.Mock).mockRejectedValueOnce(error);

    const { result } = renderHook(() => useUpdateAvatar(), { wrapper });

    const formData = new FormData();
    result.current.mutate(formData);

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.error).toEqual(error);
  });
});

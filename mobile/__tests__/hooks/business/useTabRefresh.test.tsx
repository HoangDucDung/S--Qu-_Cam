import { renderHook } from '@testing-library/react-native';
import { PROFILE_KEYS } from '@/hooks/business/useProfile';
import { useTabRefresh } from '@/hooks/business/useTabRefresh';
import { createTestQueryClient, createWrapper } from '@/testing/queryTestUtils';

describe('useTabRefresh', () => {
  it('bỏ qua lần focus đầu của mỗi tab, các lần sau làm mới đúng dữ liệu của tab', () => {
    const client = createTestQueryClient();
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    const { result } = renderHook(() => useTabRefresh(), { wrapper: createWrapper(client) });

    result.current('index');
    result.current('profile');
    expect(invalidate).not.toHaveBeenCalled();

    result.current('profile');
    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenLastCalledWith({ queryKey: PROFILE_KEYS.myProfile });
  });

  it('tab không có trong danh sách → không làm gì', () => {
    const client = createTestQueryClient();
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    const { result } = renderHook(() => useTabRefresh(), { wrapper: createWrapper(client) });
    result.current('khac');
    result.current('khac');
    expect(invalidate).not.toHaveBeenCalled();
  });
});

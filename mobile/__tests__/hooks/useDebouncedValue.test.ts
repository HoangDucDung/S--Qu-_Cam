import { act, renderHook } from '@testing-library/react-native';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

describe('useDebouncedValue', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('trả giá trị ban đầu ngay lập tức', () => {
    const { result } = renderHook(() => useDebouncedValue('pho', 300));
    expect(result.current).toBe('pho');
  });

  it('chưa đổi trước 300 ms, đổi sau 300 ms', () => {
    const { result, rerender } = renderHook(
      ({ value }: { value: string }) => useDebouncedValue(value, 300),
      { initialProps: { value: '' } }
    );

    rerender({ value: 'pho' });
    act(() => {
      jest.advanceTimersByTime(299);
    });
    expect(result.current).toBe('');

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toBe('pho');
  });

  it('gõ liên tục chỉ ra giá trị cuối cùng', () => {
    const { result, rerender } = renderHook(
      ({ value }: { value: string }) => useDebouncedValue(value, 300),
      { initialProps: { value: '' } }
    );

    ['p', 'ph', 'pho'].forEach((v) => {
      rerender({ value: v });
      act(() => {
        jest.advanceTimersByTime(100);
      });
    });
    expect(result.current).toBe('');

    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(result.current).toBe('pho');
  });
});

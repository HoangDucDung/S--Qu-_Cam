import { renderHook } from '@testing-library/react-native';
import { topSpacing, useTopInset } from '@/hooks/useTopInset';

describe('topSpacing — số đo Figma tính từ MÉP TRÊN màn (đã gồm thanh trạng thái)', () => {
  it('máy thường: giữ đúng số Figma, không cộng dồn insets.top', () => {
    expect(topSpacing(74, 24, 16)).toBe(74);
  });

  it('máy có Dynamic Island: nới ra để nội dung nằm dưới vùng tai thỏ', () => {
    expect(topSpacing(66, 62, 16)).toBe(78);
  });
});

describe('useTopInset', () => {
  it('không có SafeAreaProvider → 0 (không ném lỗi)', () => {
    const { result } = renderHook(() => useTopInset());
    expect(result.current).toBe(0);
  });
});

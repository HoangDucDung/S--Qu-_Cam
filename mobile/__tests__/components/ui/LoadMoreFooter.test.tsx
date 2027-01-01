import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { LoadMoreFooter } from '@/components/ui/LoadMoreFooter';

describe('LoadMoreFooter', () => {
  it('đang tải → hiện vòng xoay', () => {
    render(<LoadMoreFooter isLoading />);
    expect(screen.getByTestId('load-more-loading')).toBeTruthy();
  });

  it('lỗi → hiện thông báo, "Thử lại" gọi onRetry', () => {
    const onRetry = jest.fn();
    render(<LoadMoreFooter isLoading={false} errorMessage="Mất kết nối" onRetry={onRetry} />);

    expect(screen.getByText('Mất kết nối')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Thử tải thêm'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('không tải, không lỗi → không render gì', () => {
    const { toJSON } = render(<LoadMoreFooter isLoading={false} errorMessage={null} />);
    expect(toJSON()).toBeNull();
  });

  it('đang tải được ưu tiên hơn lỗi cũ (đang thử lại)', () => {
    render(<LoadMoreFooter isLoading errorMessage="Lỗi" onRetry={jest.fn()} />);
    expect(screen.getByTestId('load-more-loading')).toBeTruthy();
    expect(screen.queryByText('Lỗi')).toBeNull();
  });
});

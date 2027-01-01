import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ErrorState } from '@/components/ui/ErrorState';

describe('ErrorState', () => {
  it('hiển thị thông báo lỗi', () => {
    render(<ErrorState message="Không tải được danh sách." />);
    expect(screen.getByText('Không tải được danh sách.')).toBeTruthy();
  });

  it('bấm "Thử lại" gọi onRetry', () => {
    const onRetry = jest.fn();
    render(<ErrorState message="Lỗi" onRetry={onRetry} />);

    fireEvent.press(screen.getByLabelText('Thử lại'));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('không có nút "Thử lại" khi thiếu onRetry', () => {
    render(<ErrorState message="Lỗi" />);
    expect(screen.queryByLabelText('Thử lại')).toBeNull();
  });
});

import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { ErrorBanner } from '@/components/ui/ErrorBanner';

describe('ErrorBanner', () => {
  it('có tiêu đề và câu lỗi, trình đọc màn hình đọc cả hai', () => {
    render(<ErrorBanner title="Chưa đăng nhập được" message="Kiểm tra mạng rồi thử lại." />);
    expect(screen.getByText('Chưa đăng nhập được')).toBeTruthy();
    expect(screen.getByText('Kiểm tra mạng rồi thử lại.')).toBeTruthy();
    expect(screen.getByRole('alert', { name: 'Chưa đăng nhập được. Kiểm tra mạng rồi thử lại.' })).toBeTruthy();
  });

  it('không tiêu đề → chỉ có câu lỗi, không kèm emoji', () => {
    render(<ErrorBanner message="Đã có lỗi xảy ra." />);
    expect(screen.getByRole('alert', { name: 'Đã có lỗi xảy ra.' })).toBeTruthy();
    expect(screen.queryByText(/⚠/)).toBeNull();
  });

  it('câu rỗng → không vẽ gì', () => {
    render(<ErrorBanner message="" />);
    expect(screen.toJSON()).toBeNull();
  });
});

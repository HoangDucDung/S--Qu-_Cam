import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ActionSheet } from '@/components/ui/ActionSheet';

describe('ActionSheet', () => {
  it('KHÔNG có nút "Huỷ"; bấm lớp phủ bên ngoài → đóng', () => {
    const onClose = jest.fn();
    render(
      <ActionSheet
        visible
        title="Phở Thìn"
        onClose={onClose}
        actions={[{ label: 'Xem mục', icon: 'eye-outline', onPress: jest.fn() }]}
      />
    );
    expect(screen.queryByRole('button', { name: 'Huỷ' })).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'Đóng' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('bấm một mục → đóng bảng rồi chạy hành động', () => {
    const onClose = jest.fn();
    const onDelete = jest.fn();
    render(
      <ActionSheet
        visible
        onClose={onClose}
        actions={[{ label: 'Xoá mục', icon: 'trash-outline', destructive: true, onPress: onDelete }]}
      />
    );
    fireEvent.press(screen.getByRole('button', { name: 'Xoá mục' }));
    expect(onClose).toHaveBeenCalled();
    expect(onDelete).toHaveBeenCalled();
  });

  it('có thanh nắm để kéo xuống đóng', () => {
    render(<ActionSheet visible onClose={jest.fn()} actions={[{ label: 'Sửa mục', onPress: jest.fn() }]} />);
    expect(screen.getByTestId('bottom-sheet-grabber')).toBeTruthy();
  });
});

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { ProfileInfoCard } from '@/components/business/ProfileInfoCard';

jest.mock('@expo/vector-icons', () => {
  const { View } = require('react-native');
  return {
    Ionicons: (props: { name: string }) => <View testID={`icon-${props.name}`} />,
  };
});

describe('ProfileInfoCard', () => {
  it('hiện nhãn và giá trị', () => {
    render(<ProfileInfoCard label="Tên" value="Lucifer" />);
    expect(screen.getByText('Tên')).toBeTruthy();
    expect(screen.getByText('Lucifer')).toBeTruthy();
  });

  it('giá trị null → "Chưa cập nhật"', () => {
    render(<ProfileInfoCard label="Giới tính" value={null} />);
    expect(screen.getByText('Chưa cập nhật')).toBeTruthy();
  });

  it('có icon thì render icon', () => {
    render(<ProfileInfoCard label="Ngày sinh" value="8/3/2001" icon="calendar-outline" />);
    expect(screen.getByTestId('icon-calendar-outline')).toBeTruthy();
  });

  it('giới hạn số dòng giá trị theo valueLines (mặc định 1)', () => {
    const { rerender } = render(<ProfileInfoCard label="Địa chỉ" value="87 Nguyễn Chí Thanh" />);
    expect(screen.getByText('87 Nguyễn Chí Thanh').props.numberOfLines).toBe(1);
    rerender(<ProfileInfoCard label="Địa chỉ" value="87 Nguyễn Chí Thanh" valueLines={2} />);
    expect(screen.getByText('87 Nguyễn Chí Thanh').props.numberOfLines).toBe(2);
  });

  it('không có onPress → không phải nút', () => {
    render(<ProfileInfoCard label="Giới tính" value="Nữ" />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('có onPress → là nút, nhấn gọi handler, dùng accessibilityLabel', () => {
    const onPress = jest.fn();
    render(
      <ProfileInfoCard label="Tên" value="Lucifer" onPress={onPress} accessibilityLabel="Sửa tên" />
    );
    fireEvent.press(screen.getByRole('button', { name: 'Sửa tên' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

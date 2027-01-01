import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { PillTextField } from '@/components/ui/PillTextField';

jest.mock('@expo/vector-icons', () => {
  const { View } = require('react-native');
  return {
    Ionicons: (props: { name: string }) => <View testID={`icon-${props.name}`} />,
  };
});

describe('PillTextField', () => {
  it('gõ chữ gọi onChangeText', () => {
    const onChangeText = jest.fn();
    render(<PillTextField value="" onChangeText={onChangeText} placeholder="Tên" />);
    fireEvent.changeText(screen.getByPlaceholderText('Tên'), 'Ví chính');
    expect(onChangeText).toHaveBeenCalledWith('Ví chính');
  });

  it('accessibilityLabel mặc định là placeholder', () => {
    render(<PillTextField value="" onChangeText={jest.fn()} placeholder="Địa chỉ" />);
    expect(screen.getByLabelText('Địa chỉ')).toBeTruthy();
  });

  it('icon cuối có onPress là nút bấm được', () => {
    const onPress = jest.fn();
    render(
      <PillTextField
        value=""
        onChangeText={jest.fn()}
        placeholder="Địa chỉ"
        trailingIcon={{ name: 'location-sharp', color: '#FFB93D', onPress, accessibilityLabel: 'Tìm địa điểm' }}
      />
    );
    expect(screen.getByTestId('icon-location-sharp')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Tìm địa điểm' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('icon cuối không có onPress chỉ để trang trí', () => {
    render(
      <PillTextField
        value=""
        onChangeText={jest.fn()}
        placeholder="Số điện thoại"
        trailingIcon={{ name: 'call-outline', color: '#FFB93D' }}
      />
    );
    expect(screen.getByTestId('icon-call-outline')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('hiện chữ lỗi khi có error', () => {
    render(
      <PillTextField value="" onChangeText={jest.fn()} placeholder="Tên" error="Tên không được để trống." />
    );
    expect(screen.getByText('Tên không được để trống.')).toBeTruthy();
  });

  it('editable=false thì ô không cho sửa', () => {
    render(<PillTextField value="" onChangeText={jest.fn()} placeholder="Tên" editable={false} />);
    expect(screen.getByPlaceholderText('Tên').props.editable).toBe(false);
  });

  it('multiline vẫn hiện placeholder', () => {
    render(<PillTextField value="" onChangeText={jest.fn()} placeholder="Ghi chú" multiline />);
    expect(screen.getByPlaceholderText('Ghi chú').props.multiline).toBe(true);
  });
});

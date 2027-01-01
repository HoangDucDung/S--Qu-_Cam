import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { SettingsRow } from '@/components/ui/SettingsRow';

jest.mock('@expo/vector-icons', () => {
  const { View } = require('react-native');
  return {
    Ionicons: (props: { name: string }) => <View testID={`icon-${props.name}`} />,
  };
});

describe('SettingsRow', () => {
  it('hiện nhãn và icon', () => {
    render(<SettingsRow icon="globe-outline" label="Ngôn ngữ" onPress={jest.fn()} />);
    expect(screen.getByText('Ngôn ngữ')).toBeTruthy();
    expect(screen.getByTestId('icon-globe-outline')).toBeTruthy();
  });

  it('là nút có accessibilityLabel bằng nhãn, nhấn gọi onPress', () => {
    const onPress = jest.fn();
    render(<SettingsRow icon="lock-closed" label="Thay đổi mật khẩu" onPress={onPress} />);
    fireEvent.press(screen.getByRole('button', { name: 'Thay đổi mật khẩu' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('gắn testID', () => {
    render(
      <SettingsRow icon="globe-outline" label="Ngôn ngữ" onPress={jest.fn()} testID="row-lang" />
    );
    expect(screen.getByTestId('row-lang')).toBeTruthy();
  });
});

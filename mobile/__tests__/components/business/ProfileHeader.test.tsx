import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { ProfileHeader } from '@/components/business/ProfileHeader';

jest.mock('@expo/vector-icons', () => {
  const { View } = require('react-native');
  return {
    Ionicons: (props: { name: string }) => <View testID={`icon-${props.name}`} />,
  };
});

describe('ProfileHeader', () => {
  it('hiện tiêu đề và icon quay lại', () => {
    render(<ProfileHeader title="Hồ sơ" onBack={jest.fn()} />);
    expect(screen.getByText('Hồ sơ')).toBeTruthy();
    expect(screen.getByTestId('icon-chevron-back')).toBeTruthy();
  });

  it('nhấn "Quay lại" gọi onBack đúng 1 lần', () => {
    const onBack = jest.fn();
    render(<ProfileHeader title="Hồ sơ" onBack={onBack} />);
    fireEvent.press(screen.getByLabelText('Quay lại'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

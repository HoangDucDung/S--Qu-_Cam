import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { HomeHeader, headerPaddingTop } from '@/components/business/HomeHeader';
import { Spacing } from '@/design/tokens';

describe('HomeHeader', () => {
  it('hiện tên; chạm avatar hoặc lời chào → onAvatarPress', () => {
    const onAvatarPress = jest.fn();
    render(<HomeHeader name="Lan" onAvatarPress={onAvatarPress} />);

    expect(screen.getByText('Lan')).toBeTruthy();
    fireEvent.press(screen.getByTestId('home-avatar'));
    fireEvent.press(screen.getByLabelText('Chào Lan, mở hồ sơ'));
    expect(onAvatarPress).toHaveBeenCalledTimes(2);
  });

  it('máy không tai thỏ: lề trên 74, cao theo nội dung', () => {
    render(<HomeHeader name="Lan" topInset={24} />);
    const style = StyleSheet.flatten(screen.getByTestId('home-header-panel').props.style);
    expect(style.paddingTop).toBe(Spacing.homeHeaderPaddingTop);
    expect(style.height).toBeUndefined();
  });

  it('iPhone Dynamic Island: nội dung nằm dưới insets.top (không hở đỉnh)', () => {
    render(<HomeHeader name="Lan" topInset={62} />);
    const style = StyleSheet.flatten(screen.getByTestId('home-header-panel').props.style);
    expect(style.paddingTop).toBe(62 + Spacing[4]);
    expect(style.paddingTop).toBe(headerPaddingTop(62));
    expect(style.height).toBeUndefined();
  });
});

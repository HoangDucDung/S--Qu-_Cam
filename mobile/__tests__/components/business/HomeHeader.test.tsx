import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { HomeHeader } from '@/components/business/HomeHeader';
import { Spacing } from '@/design/tokens';

const onGreetingPress = jest.fn();
const renderHeader = (topInset?: number) =>
  render(
    <HomeHeader
      name="Lan"
      onGreetingPress={onGreetingPress}
      totalBalance="0 đ"
      fundSummary="Chưa có quỹ nào"
      topInset={topInset}
    />
  );

describe('HomeHeader', () => {
  it('hiện tên, tổng số dư, nhãn số quỹ; chạm lời chào → onGreetingPress', () => {
    renderHeader();
    expect(screen.getByText('Lan')).toBeTruthy();
    expect(screen.getByText('0 đ')).toBeTruthy();
    expect(screen.getByText('Chưa có quỹ nào')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Chào Lan, mở hồ sơ'));
    expect(onGreetingPress).toHaveBeenCalledTimes(1);
  });

  it.each([24, 62])('insets.top = %i: nội dung nằm dưới thanh trạng thái / tai thỏ, cao theo nội dung', (top) => {
    renderHeader(top);
    const style = StyleSheet.flatten(screen.getByTestId('home-header-panel').props.style);
    expect(style.paddingTop).toBe(top + Spacing[5]);
    expect(style.height).toBeUndefined();
  });
});

/**
 * Thanh tab nổi theo Apple HIG "Tab bars" — dùng chung iOS / Android.
 */
import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { FloatingTabBar, type FloatingTabItem } from '@/components/business/FloatingTabBar';
import { Colors, Spacing } from '@/design/tokens';

let mockBottomInset = 34;
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 47, bottom: mockBottomInset, left: 0, right: 0 }),
}));

jest.mock('@expo/vector-icons', () => {
  const { View } = require('react-native');
  return { Ionicons: (props: { name: string }) => <View testID={`icon-${props.name}`} /> };
});

const item = (over: Partial<FloatingTabItem>): FloatingTabItem => ({
  key: 'home',
  label: 'Trang chủ',
  icon: 'home-outline',
  iconFocused: 'home',
  focused: false,
  onPress: jest.fn(),
  ...over,
});

describe('FloatingTabBar', () => {
  beforeEach(() => {
    mockBottomInset = 34;
  });

  it('mọi tab có icon và chữ; tab đang chọn dùng icon đặc', () => {
    render(
      <FloatingTabBar
        items={[
          item({ key: 'home', focused: true, testID: 'tab-index' }),
          item({ key: 'me', label: 'Hồ sơ', icon: 'person-outline', iconFocused: 'person', testID: 'tab-profile' }),
        ]}
      />
    );
    expect(screen.getByText('Trang chủ')).toBeTruthy();
    expect(screen.getByText('Hồ sơ')).toBeTruthy();
    expect(screen.getByLabelText('Hồ sơ')).toBeTruthy();
    expect(within(screen.getByTestId('tab-index')).getByTestId('icon-home')).toBeTruthy();
    expect(within(screen.getByTestId('tab-profile')).getByTestId('icon-person-outline')).toBeTruthy();
    expect(screen.getByTestId('tab-index').props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByTestId('tab-profile').props.accessibilityState).toEqual({ selected: false });
  });

  it('chỉ có tab (role "tab"), không có nút hành động; bấm tab gọi onPress', () => {
    const onPress = jest.fn();
    render(<FloatingTabBar items={[item({ onPress })]} />);
    expect(screen.getAllByRole('tab')).toHaveLength(1);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    fireEvent.press(screen.getByLabelText('Trang chủ'));
    expect(onPress).toHaveBeenCalled();
  });

  it('ô giữa (center) nằm giữa hai nửa các tab', () => {
    const { Text } = require('react-native');
    render(
      <FloatingTabBar
        items={['A', 'B', 'C', 'D'].map((label) => item({ key: label, label, focused: true }))}
        center={<Text>GIỮA</Text>}
      />
    );
    const texts = screen.getAllByText(/^(A|B|C|D|GIỮA)$/).map((el) => el.props.children);
    expect(texts).toEqual(['A', 'B', 'GIỮA', 'C', 'D']);
  });

  it('thanh màu mực; chữ tab đang chọn màu cam', () => {
    render(<FloatingTabBar items={[item({ key: 'a', label: 'Quỹ', focused: true }), item({ key: 'b', label: 'Cá nhân' })]} />);
    const colorOf = (label: string) => StyleSheet.flatten(screen.getByText(label).props.style).color;
    expect(StyleSheet.flatten(screen.getByTestId('tab-bar-glass').props.style).backgroundColor).toBe(Colors.brand.tabBar.background);
    expect(colorOf('Quỹ')).toBe(Colors.brand.primary);
    expect(colorOf('Cá nhân')).toBe(Colors.brand.tabBar.inactive);
  });

    it('badge chỉ hiện khi có số', () => {
    render(<FloatingTabBar items={[item({ key: 'a', label: 'Tin', badge: 3 }), item({ key: 'b', label: 'Hồ sơ', badge: 0 })]} />);
    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.queryByText('0')).toBeNull();
  });

  it('chừa vùng home indicator (iPhone) và tối thiểu Spacing[3] khi máy không có (Android phím ảo)', () => {
    const { rerender } = render(<FloatingTabBar items={[item({})]} />);
    const padding = () => StyleSheet.flatten(screen.getByTestId('main-tab-bar').props.style).paddingBottom;
    expect(padding()).toBe(34);
    mockBottomInset = 0;
    rerender(<FloatingTabBar items={[item({})]} />);
    expect(padding()).toBe(Spacing[3]);
  });
});

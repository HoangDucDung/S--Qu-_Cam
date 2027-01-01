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

  it('tab đang chọn có icon đặc + chữ; tab khác chỉ icon viền (nhãn qua trợ năng)', () => {
    render(
      <FloatingTabBar
        items={[
          item({ key: 'home', focused: true, testID: 'tab-index' }),
          item({ key: 'me', label: 'Hồ sơ', icon: 'person-outline', iconFocused: 'person', testID: 'tab-profile' }),
        ]}
      />
    );
    expect(screen.getByText('Trang chủ')).toBeTruthy();
    expect(screen.queryByText('Hồ sơ')).toBeNull();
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

  it('tab đang chọn: viên vàng viền mực, rộng hơn tab khác (B+)', () => {
    render(
      <FloatingTabBar
        items={[item({ key: 'a', label: 'Trang chủ', focused: true, testID: 't1' }), item({ key: 'b', label: 'Tin', testID: 't2' })]}
      />
    );
    const pillOf = (id: string) => StyleSheet.flatten(screen.getByTestId(`${id}-pill`).props.style);
    expect(pillOf('t1').backgroundColor).toBe(Colors.brand.accent);
    expect(pillOf('t1').borderColor).toBe(Colors.brand.ink);
    expect(pillOf('t2').backgroundColor).toBeUndefined();
    expect(StyleSheet.flatten(screen.getByTestId('t1').props.style).flex).toBe(2);
    expect(StyleSheet.flatten(screen.getByTestId('t2').props.style).flex).toBe(1);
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

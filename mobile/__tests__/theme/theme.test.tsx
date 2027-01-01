/**
 * Giao diện Sáng / Tối: lựa chọn ở Hồ sơ (store) · vùng ép Tối · style cache theo giao diện.
 */
import React from 'react';
import * as RN from 'react-native';
import { Text } from 'react-native';
import { act, render, renderHook, screen } from '@testing-library/react-native';
import { useTheme, ThemeScope } from '@/theme/useTheme';
import { makeStyles } from '@/theme/makeStyles';
import { initialThemePreference, useThemeStore } from '@/store/themeStore';
import { darkColors, lightColors, PALETTES } from '@/design/palettes';
import { Colors } from '@/design/tokens';
import { ScreenBackground } from '@/components/ui/ScreenBackground';

jest.mock('expo-linear-gradient', () => {
  const { View } = require('react-native');
  return { LinearGradient: (props: { colors: string[] }) => <View testID="gradient" {...props} /> };
});

describe('useTheme', () => {
  it('chỉ có một giao diện: luôn giao diện Sáng, kể cả khi store cũ lưu "Tối"', () => {
    act(() => useThemeStore.setState({ preference: 'dark' }));
    const { result } = renderHook(() => useTheme());
    expect(result.current).toMatchObject({ scheme: 'light', isDark: false, colors: lightColors });
    expect(result.current.colors).not.toBe(darkColors);
  });

  it('ThemeScope ép giao diện (màn camera / bảng tin luôn Tối)', () => {
    act(() => useThemeStore.setState({ preference: 'light' }));
    function Probe() {
      return <Text>{useTheme().scheme}</Text>;
    }
    render(
      <ThemeScope scheme="dark">
        <Probe />
      </ThemeScope>
    );
    expect(screen.getByText('dark')).toBeTruthy();
  });
});

describe('makeStyles', () => {
  it('StyleSheet tạo một lần (cache); luôn màu bảng kem', () => {
    const useStyles = makeStyles((c) => ({ box: { backgroundColor: c.brand.background } }));
    act(() => useThemeStore.setState({ preference: 'dark' }));
    const { result, rerender } = renderHook(() => useStyles());
    const first = result.current;
    rerender({});
    expect(result.current).toBe(first);
    expect(RN.StyleSheet.flatten(first.box)?.backgroundColor).toBe(lightColors.brand.background);
  });
});

describe('bảng màu', () => {
  it('Sáng và Tối cùng cấu trúc; Colors = bảng kem (giao diện duy nhất)', () => {
    const keys = (o: object, prefix = ''): string[] =>
      Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]));
    expect(keys(lightColors).sort()).toEqual(keys(darkColors).sort());
    expect(Colors).toBe(PALETTES.light);
  });

  it('chữ đè lên ảnh luôn trắng; lớp phủ luôn tối ở mọi giao diện', () => {
    expect(lightColors.brand.onOverlay).toBe('#FFFFFF');
    expect(darkColors.brand.onOverlay).toBe('#FFFFFF');
    expect(lightColors.brand.overlay).toBe('rgba(31,18,6,0.56)');
  });

  /** Độ tương phản WCAG giữa hai màu #RRGGBB */
  const contrast = (a: string, b: string) => {
    const lum = (hex: string) =>
      [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
        .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  it('chữ đủ tương phản 4.5:1 trên nền đi kèm; chữ nhấn dùng link vì cam không đủ', () => {
    const { brand, error, errorBg } = lightColors;
    const pairs: [string, string][] = [
      [brand.onPrimary, brand.primary],
      [brand.onPrimary, brand.primaryPressed],
      [brand.onInk, brand.ink],
      [brand.link, brand.background],
      [brand.link, brand.accentSoft],
      [brand.textOnDarkMuted, brand.background],
      [brand.textOnDarkMuted, brand.surfaceMuted],
      [brand.tabBar.inactive, brand.tabBar.background],
      [brand.primary, brand.tabBar.background],
      [error, brand.background],
      [error, errorBg],
      [brand.onOverlay, brand.favorite],
    ];
    for (const [fg, bg] of pairs) expect([fg, bg, contrast(fg, bg) >= 4.5]).toEqual([fg, bg, true]);
    expect(contrast(brand.primary, brand.background)).toBeLessThan(4.5);
  });
});

describe('themeStore', () => {
  it('không còn "Theo máy": lần đầu lấy theo máy (không rõ → Tối), sau đó cố định; lưu trên máy', () => {
    const appearance = jest.spyOn(RN.Appearance, 'getColorScheme');
    appearance.mockReturnValue('light');
    expect(initialThemePreference()).toBe('light');
    appearance.mockReturnValue(null);
    expect(initialThemePreference()).toBe('dark');
    expect(['light', 'dark']).toContain(useThemeStore.getInitialState().preference);
    expect(useThemeStore.persist.getOptions().name).toBe('soquy.theme.v1');
    appearance.mockRestore();
  });

  it('bản cũ đã lưu "system" → chuyển thành Sáng / Tối', () => {
    const migrate = useThemeStore.persist.getOptions().migrate!;
    jest.spyOn(RN.Appearance, 'getColorScheme').mockReturnValueOnce('light');
    expect(migrate({ preference: 'system' }, 1)).toEqual({ preference: 'light' });
    expect(migrate({ preference: 'dark' }, 1)).toEqual({ preference: 'dark' });
  });
});

describe('ScreenBackground', () => {
  it('gradient theo giao diện', () => {
    act(() => useThemeStore.setState({ preference: 'light' }));
    render(<ScreenBackground />);
    expect(screen.getByTestId('screen-background').props.colors).toEqual([
      lightColors.brand.gradient.top,
      lightColors.brand.gradient.mid,
      lightColors.brand.gradient.bottom,
      lightColors.brand.gradient.mid,
    ]);
  });
});

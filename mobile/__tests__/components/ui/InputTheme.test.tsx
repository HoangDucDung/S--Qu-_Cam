/**
 * Hồi quy: Input dùng màu theo giao diện (brand.*) như PillTextField —
 * trước đây dùng token cũ (bgElevated / goldBorder / textPrimary) nên popup Sửa họ và tên lệch màu.
 */
import React from 'react';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Input } from '@/components/ui/Input';
import { lightColors } from '@/design/palettes';
import { useThemeStore } from '@/store/themeStore';

function fieldStyles() {
  const input = screen.getByLabelText('Họ và tên');
  const container = StyleSheet.flatten(screen.getByTestId('name-field').props.style);
  return { input: StyleSheet.flatten(input.props.style), container, placeholder: input.props.placeholderTextColor };
}

describe('Input — màu theo giao diện', () => {
  afterEach(() => act(() => useThemeStore.setState({ preference: 'light' })));

  // App chỉ có một giao diện: store cũ lưu "Tối" vẫn ra màu Sáng
  it.each([
    ['store cũ "Tối"', 'dark' as const, lightColors],
    ['Sáng', 'light' as const, lightColors],
  ])('%s: nền ô, chữ, chữ gợi ý theo brand.* của bảng kem', (_name, preference, colors) => {
    act(() => useThemeStore.setState({ preference }));
    render(<Input label="Họ và tên" accessibilityLabel="Họ và tên" inputContainerTestID="name-field" placeholder="VD: Nguyễn Văn A" value="" onChangeText={jest.fn()} />);

    const { input, container, placeholder } = fieldStyles();
    expect(container.backgroundColor).toBe(colors.brand.surface);
    expect(input.color).toBe(colors.brand.textOnDark);
    expect(placeholder).toBe(colors.brand.textOnDarkMuted);
  });

  it('đang nhập → viền màu nhấn brand.secondary', () => {
    render(<Input label="Họ và tên" accessibilityLabel="Họ và tên" inputContainerTestID="name-field" value="" onChangeText={jest.fn()} />);
    fireEvent(screen.getByLabelText('Họ và tên'), 'focus');
    expect(fieldStyles().container.borderColor).toBe(lightColors.brand.secondary);
  });

  it('ô cao tối thiểu 58; có lỗi → viền và nền đỏ nhạt', () => {
    render(<Input label="Họ và tên" accessibilityLabel="Họ và tên" inputContainerTestID="name-field" value="" error="Thiếu tên" onChangeText={jest.fn()} />);
    expect(fieldStyles().container).toMatchObject({
      minHeight: 58,
      borderColor: lightColors.error,
      backgroundColor: lightColors.errorBg,
    });
  });

  // Hồi quy: lineHeight trên TextInput làm iOS cắt chân chữ (y, j, g) ở ô đăng nhập / đăng ký
  it('ô nhập không đặt lineHeight, không đệm dọc → không cắt chân chữ', () => {
    render(<Input label="Họ và tên" accessibilityLabel="Họ và tên" inputContainerTestID="name-field" value="jy" onChangeText={jest.fn()} />);
    const { input } = fieldStyles();
    expect(input.lineHeight).toBeUndefined();
    expect(input.paddingVertical).toBe(0);
  });
});

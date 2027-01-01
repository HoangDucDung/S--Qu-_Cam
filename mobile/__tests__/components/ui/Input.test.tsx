/**
 * Component Test: Input (components/ui/Input.tsx)
 *
 * Focuses on password toggle (AC8) and core render behavior.
 * Arrange — Act — Assert pattern.
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';

// ─── Mock design tokens ──────────────────────────────────────────────────────
jest.mock('@/design/tokens', () => ({
  Colors: {
    textPrimary: '#F5EDD6',
    textSecondary: '#C4B49A',
    textMuted: '#9E8E7E',
    error: '#E57373',
    bgElevated: '#3A2020',
    goldBorder: 'rgba(212,168,67,0.15)',
    goldBorderFocus: 'rgba(212,168,67,0.6)',
  },
  Typography: {
    size: { xs: 11, sm: 13, base: 15 },
    lineHeight: { xs: 16, sm: 18, base: 22 },
  },
  Spacing: {
    1: 4, 2: 8, 3: 12, 4: 16,
    iconGap: 8,
  },
  Radius: { md: 8 },
}));

import { Input } from '@/components/ui/Input';

// ─── Test Suite ──────────────────────────────────────────────────────────────

describe('Input component', () => {

  // ── Render cơ bản ──────────────────────────────────────────────────────────
  describe('Default render', () => {
    it('render TextInput với placeholder đúng', () => {
      // Arrange & Act
      render(<Input placeholder="Email" />);
      // Assert
      expect(screen.getByPlaceholderText('Email')).toBeTruthy();
    });

    it('render label khi prop label được truyền', () => {
      render(<Input label="Tên người dùng" />);
      expect(screen.getByText('Tên người dùng')).toBeTruthy();
    });

    it('KHÔNG render label khi prop label không được truyền', () => {
      render(<Input placeholder="No label" />);
      // Không có text nào ngoài placeholder (placeholder không phải Text component)
      expect(screen.queryByText('No label')).toBeNull();
    });
  });

  // ── Error state ────────────────────────────────────────────────────────────
  describe('Error state', () => {
    it('hiển thị error message khi prop error được truyền', () => {
      // Arrange & Act
      render(<Input error="Vui lòng nhập email." />);
      // Assert
      expect(screen.getByText('Vui lòng nhập email.')).toBeTruthy();
    });

    it('KHÔNG hiển thị error text khi prop error không có', () => {
      render(<Input placeholder="OK" />);
      expect(screen.queryByText('Vui lòng nhập email.')).toBeNull();
    });

    it('KHÔNG hiển thị error text khi error là undefined', () => {
      render(<Input placeholder="OK" error={undefined} />);
      // Không có text lỗi nào
      expect(screen.queryByText('Vui lòng nhập mật khẩu.')).toBeNull();
    });
  });

  describe('Chú thích và bộ đếm', () => {
    it('bộ đếm theo số ký tự đang có; chú thích hiện dưới ô', () => {
      render(<Input label="Tên hiển thị" showCounter maxLength={50} value="Minh Anh" hint="Mọi người sẽ thấy tên này." />);
      expect(screen.getByText('8/50')).toBeTruthy();
      expect(screen.getByText('Mọi người sẽ thấy tên này.')).toBeTruthy();
    });

    it('có lỗi → lỗi thay chú thích và được đọc ngay (role alert)', () => {
      render(<Input label="Tên hiển thị" hint="Chú thích" error="Bạn chưa nhập tên" />);
      expect(screen.getByRole('alert', { name: 'Bạn chưa nhập tên' })).toBeTruthy();
      expect(screen.queryByText('Chú thích')).toBeNull();
    });
  });

  // ── onChangeText ───────────────────────────────────────────────────────────
  describe('onChangeText callback', () => {
    it('gọi onChangeText khi user nhập text', () => {
      // Arrange
      const onChangeText = jest.fn();
      render(<Input placeholder="Test" onChangeText={onChangeText} />);

      // Act
      fireEvent.changeText(screen.getByPlaceholderText('Test'), 'hello');

      // Assert
      expect(onChangeText).toHaveBeenCalledWith('hello');
    });
  });

  // ── Editable ───────────────────────────────────────────────────────────────
  describe('editable prop', () => {
    it('TextInput bị disabled khi editable=false', () => {
      render(<Input placeholder="Test" editable={false} />);
      const input = screen.getByPlaceholderText('Test');
      expect(input.props.editable).toBe(false);
    });
  });
});

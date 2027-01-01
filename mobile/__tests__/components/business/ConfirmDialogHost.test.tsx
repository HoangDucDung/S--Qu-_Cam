/**
 * `ConfirmDialogHost` + `confirmDestructive`: hộp xác nhận vẽ bằng bảng trượt chung (KHÔNG Alert hệ thống).
 */
import React from 'react';
import { Alert, Modal } from 'react-native';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { ConfirmDialogHost } from '@/components/business/ConfirmDialogHost';
import { confirmDestructive } from '@/lib/feedback';
import { lightColors } from '@/design/palettes';

function open(overrides: Partial<Parameters<typeof confirmDestructive>[0]> = {}) {
  const onConfirm = jest.fn();
  const onCancel = jest.fn();
  act(() => {
    confirmDestructive({
      title: 'Xoá mục',
      message: 'Bạn có chắc muốn xoá mục này?',
      confirmLabel: 'Xoá',
      onConfirm,
      onCancel,
      ...overrides,
    });
  });
  return { onConfirm, onCancel };
}

describe('ConfirmDialogHost', () => {
  it('chưa có yêu cầu → không vẽ gì', () => {
    render(<ConfirmDialogHost />);
    expect(screen.queryByTestId('confirm-dialog')).toBeNull();
  });

  it('confirmDestructive → popup có tiêu đề, nội dung, "Huỷ" + nút đỏ; không gọi Alert hệ thống', () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    render(<ConfirmDialogHost />);
    open();

    const dialog = screen.getByTestId('confirm-dialog');
    expect(within(dialog).getByRole('header', { name: 'Xoá mục' })).toBeTruthy();
    expect(within(dialog).getByText('Bạn có chắc muốn xoá mục này?')).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Huỷ' })).toBeTruthy();
    const confirm = screen.getByTestId('confirm-dialog-confirm');
    expect(confirm).toHaveStyle({ backgroundColor: lightColors.brand.favorite });
    expect(alertSpy).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  it("tone: 'neutral' → nút mực (Đăng xuất không phải thao tác phá huỷ)", () => {
    render(<ConfirmDialogHost />);
    open({ tone: 'neutral' });
    expect(screen.getByTestId('confirm-dialog-confirm')).toHaveStyle({ backgroundColor: lightColors.brand.ink });
  });

  it('nút Back (Android) = huỷ', () => {
    render(<ConfirmDialogHost />);
    const { onConfirm, onCancel } = open();

    fireEvent(screen.UNSAFE_getByType(Modal), 'requestClose');
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('bấm nút đỏ → đóng popup rồi onConfirm', () => {
    render(<ConfirmDialogHost />);
    const { onConfirm, onCancel } = open();

    fireEvent.press(screen.getByRole('button', { name: 'Xoá' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.queryByTestId('confirm-dialog')).toBeNull();
  });

  it('bấm "Ở lại" (nhãn huỷ tuỳ chỉnh) → đóng, onCancel, không onConfirm', () => {
    render(<ConfirmDialogHost />);
    const { onConfirm, onCancel } = open({ cancelLabel: 'Ở lại', confirmLabel: 'Bỏ thay đổi' });

    fireEvent.press(screen.getByRole('button', { name: 'Ở lại' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.queryByTestId('confirm-dialog')).toBeNull();
  });

  it('bấm ra ngoài (lớp phủ) = huỷ', () => {
    render(<ConfirmDialogHost />);
    const { onConfirm, onCancel } = open();

    fireEvent.press(screen.getByLabelText('Đóng'));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.queryByTestId('confirm-dialog')).toBeNull();
  });

  it('mở hộp mới khi hộp cũ còn → thay bằng hộp mới', () => {
    render(<ConfirmDialogHost />);
    open();
    open({ title: 'Đăng xuất', message: 'Bạn muốn đăng xuất?', confirmLabel: 'Đăng xuất' });

    expect(screen.queryByRole('header', { name: 'Xoá mục' })).toBeNull();
    expect(screen.getByRole('header', { name: 'Đăng xuất' })).toBeTruthy();
  });
});

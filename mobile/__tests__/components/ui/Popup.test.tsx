/**
 * Popup dùng chung (Popup → PopupView → PopupActions): tiêu đề / mô tả / nội dung / hàng nút, nút chính chặn bấm
 * hai lần, đang chạy khoá nút phụ, đóng bằng lớp phủ chỉ khi bật, Back Android
 */
import React from 'react';
import { Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Popup } from '@/components/ui/Popup';
import { PopupView } from '@/components/ui/PopupView';
import { PopupActions } from '@/components/ui/PopupActions';

describe('Popup', () => {
  it('hiện tiêu đề, mô tả, nội dung và các nút; ẩn khi visible=false', () => {
    const { rerender } = render(
      <Popup
        visible
        onClose={jest.fn()}
        title="Đổi mật khẩu"
        message="Mô tả ngắn"
        actions={[{ label: 'Hủy', onPress: jest.fn() }, { label: 'Lưu', onPress: jest.fn() }]}
        testID="popup"
      >
        <Text>Nội dung riêng</Text>
      </Popup>
    );

    expect(screen.getByTestId('popup')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Đổi mật khẩu' })).toBeTruthy();
    expect(screen.getByText('Mô tả ngắn')).toBeTruthy();
    expect(screen.getByText('Nội dung riêng')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Hủy' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Lưu' })).toBeTruthy();

    rerender(<Popup visible={false} onClose={jest.fn()} title="Đổi mật khẩu" testID="popup" />);
    expect(screen.queryByTestId('popup')).toBeNull();
  });

  it('mặc định bấm lớp phủ KHÔNG đóng (form không mất dữ liệu); dismissOnBackdrop → đóng', () => {
    const onClose = jest.fn();
    const { rerender } = render(<Popup visible onClose={onClose} title="Form" />);
    expect(screen.queryByRole('button', { name: 'Đóng' })).toBeNull();

    rerender(<Popup visible onClose={onClose} title="Thông báo" dismissOnBackdrop />);
    fireEvent.press(screen.getByRole('button', { name: 'Đóng' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('nút Back Android (onRequestClose) → onClose', () => {
    const onClose = jest.fn();
    render(<Popup visible onClose={onClose} title="Form" testID="popup" />);

    const modal = screen.UNSAFE_getByType(require('react-native').Modal);
    modal.props.onRequestClose();

    expect(onClose).toHaveBeenCalled();
  });
});

describe('PopupView', () => {
  it('có icon → tiêu đề / mô tả căn giữa; không icon → căn trái', () => {
    const { rerender } = render(<PopupView icon="checkmark" title="Thành công" message="Xong rồi" />);
    expect(screen.getByText('Thành công').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ textAlign: 'center' })])
    );

    rerender(<PopupView title="Form" />);
    expect(screen.getByText('Form').props.style).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ textAlign: 'center' })])
    );
  });
});

describe('PopupActions', () => {
  it('mặc định nút cuối là nút chính; bấm gọi đúng onPress', () => {
    const cancel = jest.fn();
    const save = jest.fn();
    render(
      <PopupActions
        actions={[
          { label: 'Hủy', onPress: cancel },
          { label: 'Lưu', onPress: save, testID: 'save' },
        ]}
      />
    );

    fireEvent.press(screen.getByRole('button', { name: 'Hủy' }));
    fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));

    expect(cancel).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('nút chính trả Promise → khoá tới khi xong (chặn bấm hai lần)', async () => {
    let finish: () => void = () => {};
    const save = jest.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    render(<PopupActions actions={[{ label: 'Lưu', onPress: save }]} />);

    fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(save).toHaveBeenCalledTimes(1);

    await act(async () => finish());
    fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(save).toHaveBeenCalledTimes(2);
  });

  it('busy → vòng xoay thay chữ, nút phụ bị khoá', () => {
    const cancel = jest.fn();
    render(
      <PopupActions
        actions={[
          { label: 'Hủy', onPress: cancel },
          { label: 'Lưu', onPress: jest.fn(), busy: true },
        ]}
      />
    );

    expect(screen.queryByText('Lưu')).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Hủy' }));
    expect(cancel).not.toHaveBeenCalled();
  });

  it('disabled → không gọi onPress, accessibilityState.disabled', () => {
    const save = jest.fn();
    render(<PopupActions actions={[{ label: 'Lưu', onPress: save, disabled: true }]} />);

    const button = screen.getByRole('button', { name: 'Lưu' });
    expect(button.props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(button);
    expect(save).not.toHaveBeenCalled();
  });
});

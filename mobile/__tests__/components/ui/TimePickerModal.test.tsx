import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { TimePickerModal } from '@/components/ui/TimePickerModal';

describe('TimePickerModal', () => {
  it('chọn giờ + phút rồi "Xong" → onConfirm', () => {
    const onConfirm = jest.fn();
    render(
      <TimePickerModal
        visible
        title="Thời gian mở cửa"
        initial={{ hour: 9, minute: 0 }}
        onConfirm={onConfirm}
        onCancel={jest.fn()}
      />
    );
    expect(screen.getByText('Thời gian mở cửa')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Chọn 18 giờ'));
    fireEvent.press(screen.getByLabelText('Chọn 30 phút'));
    fireEvent.press(screen.getByRole('button', { name: 'Xong' }));
    expect(onConfirm).toHaveBeenCalledWith({ hour: 18, minute: 30 });
  });

  it('"Xong" ngay → trả về giá trị ban đầu', () => {
    const onConfirm = jest.fn();
    render(
      <TimePickerModal visible title="t" initial={{ hour: 22, minute: 0 }} onConfirm={onConfirm} onCancel={jest.fn()} />
    );
    fireEvent.press(screen.getByRole('button', { name: 'Xong' }));
    expect(onConfirm).toHaveBeenCalledWith({ hour: 22, minute: 0 });
  });

  it('"Huỷ" → onCancel, không gọi onConfirm', () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    render(
      <TimePickerModal visible title="t" initial={{ hour: 9, minute: 0 }} onConfirm={onConfirm} onCancel={onCancel} />
    );
    fireEvent.press(screen.getByRole('button', { name: 'Huỷ' }));
    expect(onCancel).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('cột phút có đủ 0–59 (không làm tròn bước 5)', () => {
    render(
      <TimePickerModal visible title="t" initial={{ hour: 9, minute: 0 }} onConfirm={jest.fn()} onCancel={jest.fn()} />
    );
    expect(screen.getByLabelText('Chọn 0 phút')).toBeTruthy();
    expect(screen.getByLabelText('Chọn 7 phút')).toBeTruthy();
    expect(screen.getByLabelText('Chọn 59 phút')).toBeTruthy();
    expect(screen.getAllByLabelText(/^Chọn \d+ phút$/)).toHaveLength(60);
  });

  it('phút ban đầu lẻ (7) → giữ nguyên 7, không làm tròn', () => {
    const onConfirm = jest.fn();
    render(
      <TimePickerModal visible title="t" initial={{ hour: 9, minute: 7 }} onConfirm={onConfirm} onCancel={jest.fn()} />
    );
    fireEvent.press(screen.getByRole('button', { name: 'Xong' }));
    expect(onConfirm).toHaveBeenCalledWith({ hour: 9, minute: 7 });
  });
});

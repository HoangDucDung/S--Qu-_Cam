import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Checkbox } from '@/components/ui/Checkbox';

describe('Checkbox', () => {
  it('chạm đổi trạng thái; trình đọc màn hình biết đang chọn hay chưa', () => {
    const onChange = jest.fn();
    const { rerender } = render(<Checkbox checked={false} onChange={onChange} label="Tôi đồng ý" />);
    const box = () => screen.getByRole('checkbox', { name: 'Tôi đồng ý' });
    expect(box().props.accessibilityState).toMatchObject({ checked: false });
    fireEvent.press(box());
    expect(onChange).toHaveBeenLastCalledWith(true);

    rerender(<Checkbox checked onChange={onChange} label="Tôi đồng ý" />);
    expect(box().props.accessibilityState).toMatchObject({ checked: true });
    fireEvent.press(box());
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it('vùng chạm tối thiểu 44', () => {
    render(<Checkbox checked={false} onChange={jest.fn()} label="Tôi đồng ý" />);
    expect(StyleSheet.flatten(screen.getByRole('checkbox').props.style).minHeight).toBeGreaterThanOrEqual(44);
  });

  it('lỗi hiện dưới ô và được đọc ngay; đang khoá thì không đổi', () => {
    const onChange = jest.fn();
    render(<Checkbox checked={false} onChange={onChange} label="Tôi đồng ý" error="Bạn cần đồng ý" disabled />);
    expect(screen.getByRole('alert', { name: 'Bạn cần đồng ý' })).toBeTruthy();
    fireEvent.press(screen.getByRole('checkbox'));
    expect(onChange).not.toHaveBeenCalled();
  });
});

/**
 * OtpCodeInput — 6 ô số: chỉ nhận số, ghép đúng vị trí, dán cả mã, xoá lùi về ô trước
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { OtpCodeInput } from '@/components/auths/OtpCodeInput';

const box = (n: number) => screen.getByLabelText(`Chữ số ${n} của mã OTP`);

describe('OtpCodeInput', () => {
  it('vẽ 6 ô, mỗi ô hiện đúng chữ số của mã', () => {
    render(<OtpCodeInput value="12" onChange={jest.fn()} />);

    expect(box(1).props.value).toBe('1');
    expect(box(2).props.value).toBe('2');
    expect(box(3).props.value).toBe('');
    expect(screen.getAllByLabelText(/Chữ số \d của mã OTP/)).toHaveLength(6);
  });

  it('gõ một số → ghép vào đúng vị trí; ký tự không phải số bị bỏ', () => {
    const onChange = jest.fn();
    render(<OtpCodeInput value="12" onChange={onChange} />);

    fireEvent.changeText(box(3), '7');
    expect(onChange).toHaveBeenLastCalledWith('127');

    fireEvent.changeText(box(3), 'a');
    expect(onChange).toHaveBeenLastCalledWith('12');
  });

  it('dán cả mã vào ô đầu → điền đủ 6 số (bỏ ký tự thừa)', () => {
    const onChange = jest.fn();
    render(<OtpCodeInput value="" onChange={onChange} />);

    fireEvent.changeText(box(1), '123 4567');

    expect(onChange).toHaveBeenLastCalledWith('123456');
  });

  it('xoá lùi ở ô trống → xoá chữ số ô trước', () => {
    const onChange = jest.fn();
    render(<OtpCodeInput value="123" onChange={onChange} />);

    fireEvent(box(4), 'keyPress', { nativeEvent: { key: 'Backspace' } });

    expect(onChange).toHaveBeenLastCalledWith('12');
  });

  it('editable=false → khoá mọi ô', () => {
    render(<OtpCodeInput value="" onChange={jest.fn()} editable={false} />);

    expect(box(1).props.editable).toBe(false);
  });
});

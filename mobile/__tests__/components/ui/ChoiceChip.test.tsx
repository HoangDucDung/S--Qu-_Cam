import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ChoiceChip } from '@/components/ui/ChoiceChip';

describe('ChoiceChip', () => {
  it('vai trò radio, checked theo selected, bấm gọi onPress', () => {
    const onPress = jest.fn();
    const { rerender } = render(<ChoiceChip label="Đã đến" selected={false} onPress={onPress} />);

    const chip = screen.getByRole('radio', { name: 'Đã đến' });
    expect(chip.props.accessibilityState).toEqual({ checked: false });
    fireEvent.press(chip);
    expect(onPress).toHaveBeenCalledTimes(1);

    rerender(<ChoiceChip label="Đã đến" selected onPress={onPress} />);
    expect(screen.getByRole('radio', { name: 'Đã đến' }).props.accessibilityState).toEqual({ checked: true });
  });
});

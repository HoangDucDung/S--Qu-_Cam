import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { FilterIconButton } from '@/components/ui/FilterIconButton';

describe('FilterIconButton', () => {
  it('bấm gọi onPress; không bật bộ lọc → nhãn "Bộ lọc", không có huy hiệu', () => {
    const onPress = jest.fn();
    render(<FilterIconButton count={0} onPress={onPress} testID="f" />);

    fireEvent.press(screen.getByLabelText('Bộ lọc'));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('f-badge')).toBeNull();
  });

  it('có bộ lọc → huy hiệu số + nhãn đọc số lượng', () => {
    render(<FilterIconButton count={3} onPress={jest.fn()} testID="f" />);

    expect(screen.getByLabelText('Bộ lọc, đang bật 3')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
  });
});

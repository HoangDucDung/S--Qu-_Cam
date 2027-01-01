import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { SegmentedControl } from '@/components/ui/SegmentedControl';

describe('SegmentedControl', () => {
  it('renders all options', () => {
    const options = ['Option 1', 'Option 2'];
    render(
      <SegmentedControl
        options={options}
        selectedIndex={0}
        onChange={jest.fn()}
      />
    );

    expect(screen.getByText('Option 1')).toBeTruthy();
    expect(screen.getByText('Option 2')).toBeTruthy();
  });

  it('calls onChange with correct index when an option is pressed', () => {
    const onChangeMock = jest.fn();
    const options = ['Option 1', 'Option 2'];
    render(
      <SegmentedControl
        options={options}
        selectedIndex={0}
        onChange={onChangeMock}
      />
    );

    fireEvent.press(screen.getByText('Option 2'));
    expect(onChangeMock).toHaveBeenCalledWith(1);
  });
});

import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SettingsExpandRow } from '@/components/ui/SettingsExpandRow';

describe('SettingsExpandRow', () => {
  it('mặc định thu: không hiện dòng con; bấm → mở, bấm lại → thu', () => {
    render(
      <SettingsExpandRow icon="document-text-outline" label="Điều khoản & quyền riêng tư" testID="row">
        <Text>Dòng con</Text>
      </SettingsExpandRow>
    );

    const row = screen.getByRole('button', { name: 'Điều khoản & quyền riêng tư' });
    expect(row.props.accessibilityState).toEqual({ expanded: false });
    expect(screen.queryByText('Dòng con')).toBeNull();

    fireEvent.press(row);
    expect(screen.getByText('Dòng con')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Điều khoản & quyền riêng tư' }).props.accessibilityState).toEqual({ expanded: true });

    fireEvent.press(screen.getByTestId('row'));
    expect(screen.queryByText('Dòng con')).toBeNull();
  });

  it('defaultExpanded → mở sẵn', () => {
    render(
      <SettingsExpandRow icon="document-text-outline" label="Mục" defaultExpanded>
        <Text>Dòng con</Text>
      </SettingsExpandRow>
    );
    expect(screen.getByText('Dòng con')).toBeTruthy();
  });
});

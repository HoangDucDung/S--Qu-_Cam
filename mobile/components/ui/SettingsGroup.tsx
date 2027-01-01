import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@/theme/makeStyles';

interface SettingsGroupProps {
  children: React.ReactNode;
  testID?: string;
}

/**
 * Nhóm dòng cài đặt: các dòng `grouped` nằm phẳng trên nền màn, giữa các dòng là đường kẻ mảnh.
 */
export function SettingsGroup({ children, testID }: SettingsGroupProps) {
  const styles = useStyles();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View testID={testID}>
      {items.map((child, index) => (
        <View key={index} style={index > 0 ? styles.divided : undefined}>
          {child}
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  divided: {
    borderTopWidth: 1,
    borderTopColor: c.dividerOnDark,
  },
}));

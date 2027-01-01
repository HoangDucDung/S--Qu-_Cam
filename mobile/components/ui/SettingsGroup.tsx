import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@/theme/makeStyles';
import { surfaceCard } from '@/theme/controls';

interface SettingsGroupProps {
  children: React.ReactNode;
  testID?: string;
}

/**
 * Nhóm dòng cài đặt — B+ (artifact "B+ · Hồ sơ"): MỘT thẻ sticker chứa các dòng `grouped`,
 * giữa các dòng là đường kẻ mảnh màu mực nhạt.
 */
export function SettingsGroup({ children, testID }: SettingsGroupProps) {
  const styles = useStyles();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={styles.card} testID={testID}>
      {items.map((child, index) => (
        <View key={index} style={index > 0 ? styles.divided : undefined}>
          {child}
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  card: {
    ...surfaceCard(c),
    paddingVertical: 2,
    overflow: 'hidden',
  },
  divided: {
    borderTopWidth: 2,
    borderTopColor: c.dividerOnDark,
  },
}));

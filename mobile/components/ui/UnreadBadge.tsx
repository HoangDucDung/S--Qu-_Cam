import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { t } from '@/lib/i18n';

interface UnreadBadgeProps {
  count: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Chấm đỏ số chưa đọc / lời mời đang chờ. 0 → không hiển thị; > 9 → "9+" */
export function UnreadBadge({ count, style, testID }: UnreadBadgeProps) {
  const styles = useStyles();
  if (count <= 0) return null;
  const label = count > 9 ? '9+' : String(count);
  return (
    <View
      style={[styles.badge, style]}
      accessibilityLabel={t('{count} mục mới', { count })}
      testID={testID}
    >
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  badge: {
    minWidth: Spacing.badgeSize,
    height: Spacing.badgeSize,
    paddingHorizontal: Spacing[1],
    borderRadius: Radius.full,
    backgroundColor: c.brand.badge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: c.brand.onBadge,
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.size.badge,
  },
}));

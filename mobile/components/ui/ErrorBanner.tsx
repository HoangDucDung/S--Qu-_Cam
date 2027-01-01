import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

export interface ErrorBannerProps {
  message: string;
  /** Dòng đậm trên câu lỗi (VD "Chưa đăng nhập được") */
  title?: string;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Khối lỗi đỏ nằm trong màn. Trình đọc màn hình đọc ngay khi hiện. */
export function ErrorBanner({ message, title, icon = 'alert-circle-outline', style, testID = 'error-banner' }: ErrorBannerProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  if (!message) return null;

  return (
    <View
      style={[styles.banner, style]}
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      accessibilityLabel={title ? `${title}. ${message}` : message}
      testID={testID}
    >
      <Ionicons name={icon} size={22} color={colors.error} />
      <View style={styles.texts}>
        {title ? <Text style={styles.title}>{title}</Text> : null}
        <Text style={styles.text}>{message}</Text>
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  banner: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: c.errorBg,
    borderRadius: Radius.xl,
    paddingHorizontal: Spacing[4],
    paddingVertical: 14,
  },
  texts: {
    flex: 1,
  },
  title: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm + 1,
    color: c.brand.textOnDark,
  },
  text: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm + 1,
    color: c.brand.textOnDark,
  },
}));

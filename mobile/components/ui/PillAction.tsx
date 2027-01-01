import React from 'react';
import { Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GuardedPressable } from '@/components/ui/GuardedPressable';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

interface PillActionProps {
  label: string;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  onPress: () => unknown;
  /** Nền cam nhạt (đặt trên nền trắng); mặc định nền trắng (đặt trên nền màu) */
  soft?: boolean;
  testID?: string;
}

/** Nút nhỏ hình viên thuốc: icon + chữ (VD "Tạo quỹ", "Thêm ảnh", "Sửa quỹ") */
export function PillAction({ label, icon, onPress, soft = false, testID }: PillActionProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <GuardedPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      style={({ pressed }) => [styles.pill, soft && styles.soft, pressed && styles.pressed]}
    >
      {icon ? <Ionicons name={icon} size={20} color={colors.brand.textOnDark} /> : null}
      <Text style={styles.label}>{label}</Text>
    </GuardedPressable>
  );
}

const useStyles = makeStyles((c) => ({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    minHeight: Spacing.minTouchTarget,
    paddingHorizontal: Spacing[4],
    borderRadius: Radius.full,
    backgroundColor: c.brand.surface,
  },
  soft: {
    backgroundColor: c.brand.accentSoft,
  },
  label: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.icon,
    lineHeight: Typography.lineHeight.base,
  },
  pressed: {
    opacity: 0.7,
  },
}));

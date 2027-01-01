import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GuardedPressable } from '@/components/ui/GuardedPressable';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { showComingSoon } from '@/lib/feedback';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

interface FundAction {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  /** Tên tính năng hiện trong bảng "Tính năng đang phát triển" (FR-032) */
  feature: string;
}

/** Hàng lối tắt (icon trên, chữ dưới). Các chức năng này chưa làm → bấm vào chỉ báo đang phát triển. */
export function FundActions({ actions }: { actions: FundAction[] }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      {actions.map(({ icon, label, feature }) => (
        <GuardedPressable
          key={label}
          onPress={() => showComingSoon(feature)}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <View style={styles.icon}>
            <Ionicons name={icon} size={24} color={colors.brand.textOnDark} />
          </View>
          <Text style={styles.label}>{label}</Text>
        </GuardedPressable>
      ))}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: 'row',
    gap: 6,
  },
  action: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing[2],
  },
  icon: {
    width: 58,
    height: 58,
    borderRadius: Radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.brand.accentSoft,
  },
  label: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
}));

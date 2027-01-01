import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { glassPill, primaryPill } from '@/theme/controls';
import { GuardedPressable } from '@/components/ui/GuardedPressable';

/** Một nút ở hàng nút cuối popup */
export interface PopupAction {
  label: string;
  /** Trả Promise → nút chính tự khoá tới khi xong (`GuardedPressable`) */
  onPress: () => unknown;
  /**
   * `primary`: viên thuốc màu chính (hành động chính — gọi API thì chống bấm hai lần).
   * `destructive`: như `primary` nhưng nền đỏ (Xoá, Đăng xuất, Bỏ thay đổi…).
   * `secondary`: viên thuốc kem viền mực (Hủy / Để sau). Mặc định: nút cuối là `primary`, còn lại `secondary`.
   */
  variant?: 'primary' | 'destructive' | 'secondary';
  /** Đang chạy (VD `mutation.isPending`) → vòng xoay thay chữ, khoá nút */
  busy?: boolean;
  disabled?: boolean;
  /** Nhãn trợ năng khác chữ hiển thị (VD chữ "Lưu", nhãn "Lưu điểm") */
  accessibilityLabel?: string;
  testID?: string;
}

interface PopupActionsProps {
  actions: PopupAction[];
  /** Nút vừa nội dung, căn phải và tự xuống hàng nếu thiếu chiều rộng. */
  compact?: boolean;
}

/**
 * Hàng nút cuối popup (B+): các nút chia đều một hàng; một nút → rộng hết hàng.
 * Nút chính dùng `GuardedPressable` (chặn bấm hai lần); đang `busy` thì mọi nút khác cũng khoá.
 */
export function PopupActions({ actions, compact = false }: PopupActionsProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const anyBusy = actions.some((a) => a.busy);

  return (
    <View style={[styles.row, compact && styles.compactRow]}>
      {actions.map((action, index) => {
        const variant = action.variant ?? (index === actions.length - 1 ? 'primary' : 'secondary');
        const label = action.accessibilityLabel ?? action.label;
        if (variant !== 'secondary') {
          const destructive = variant === 'destructive';
          const disabled = !!action.disabled;
          return (
            <GuardedPressable
              key={action.label}
              onPress={action.onPress}
              busy={action.busy}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ disabled }}
              testID={action.testID}
              style={({ pressed }) => [
                styles.button,
                compact && styles.compactButton,
                styles.primary,
                destructive && styles.destructive,
                disabled && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              {action.busy ? (
                <ActivityIndicator color={destructive ? colors.brand.onOverlay : colors.brand.onPrimary} />
              ) : (
                <Text style={[styles.primaryText, destructive && styles.destructiveText]} numberOfLines={compact ? undefined : 1}>
                  {action.label}
                </Text>
              )}
            </GuardedPressable>
          );
        }
        const disabled = !!action.disabled || anyBusy;
        return (
          <Pressable
            key={action.label}
            onPress={() => action.onPress()}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled }}
            testID={action.testID}
            style={({ pressed }) => [
              styles.button,
              compact && styles.compactButton,
              styles.secondary,
              disabled && styles.disabled,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.secondaryText} numberOfLines={compact ? undefined : 1}>
              {action.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: 'row',
    gap: Spacing[3],
  },
  compactRow: {
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
  },
  compactButton: {
    flex: 0,
    maxWidth: '100%',
    minWidth: Spacing.minTouchTarget,
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[5],
  },
  button: {
    flex: 1,
    minHeight: Spacing.authButtonHeight,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing[3],
  },
  primary: {
    ...primaryPill(c),
  },
  secondary: {
    ...glassPill(c),
  },
  destructive: {
    backgroundColor: c.brand.favorite,
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.75,
  },
  primaryText: {
    color: c.brand.onPrimary,
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.size.base,
  },
  destructiveText: {
    color: c.brand.onOverlay,
  },
  secondaryText: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.base,
  },
}));

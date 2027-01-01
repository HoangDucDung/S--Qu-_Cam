import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { t } from '@/lib/i18n';
import { GuardedPressable } from '@/components/ui/GuardedPressable';

export interface ErrorStateProps {
  message: string;
  /** Không truyền → không hiện nút "Thử lại" (lỗi không thể thử lại) */
  onRetry?: () => unknown;
}

/** Trạng thái lỗi toàn khối cho màn hình/khối dữ liệu bất đồng bộ */
export function ErrorState({ message, onRetry }: ErrorStateProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.container} accessibilityRole="alert">
      <Ionicons name="alert-circle-outline" size={28} color={colors.error} />
      <Text style={styles.message}>{message}</Text>
      {onRetry ? (
        <GuardedPressable
          onPress={onRetry}
          style={({ pressed }) => [styles.retry, pressed && styles.retryPressed]}
          accessibilityRole="button"
          accessibilityLabel={t('Thử lại')}
        >
          <Text style={styles.retryText}>{t('Thử lại')}</Text>
        </GuardedPressable>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing[6],
    paddingHorizontal: Spacing[5],
    gap: Spacing[3],
  },
  message: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_500Medium',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
    textAlign: 'center',
  },
  retry: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing[4],
    borderRadius: Radius.pill,
    backgroundColor: c.brand.primary,
  },
  retryPressed: {
    backgroundColor: c.brand.primaryPressed,
  },
  retryText: {
    color: c.brand.onPrimary,
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.size.sm,
  },
}));

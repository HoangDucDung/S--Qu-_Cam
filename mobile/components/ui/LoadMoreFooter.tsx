import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { t } from '@/lib/i18n';
import { GuardedPressable } from '@/components/ui/GuardedPressable';

export interface LoadMoreFooterProps {
  /** Đang tải trang kế tiếp */
  isLoading: boolean;
  /** Lỗi tải trang kế tiếp — có giá trị thì hiện thông báo + "Thử lại" */
  errorMessage?: string | null;
  onRetry?: () => unknown;
  /** Danh sách cuộn ngang → thu gọn chiều rộng */
  horizontal?: boolean;
}

/** Chân danh sách lazy load: vòng xoay khi đang tải thêm, lỗi kèm nút thử lại */
export function LoadMoreFooter({
  isLoading,
  errorMessage,
  onRetry,
  horizontal = false,
}: LoadMoreFooterProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  if (isLoading) {
    return (
      <View style={[styles.container, horizontal && styles.horizontal]} testID="load-more-loading">
        <ActivityIndicator size="small" color={colors.brand.link} />
      </View>
    );
  }

  if (errorMessage) {
    return (
      <View style={[styles.container, horizontal && styles.horizontal]} accessibilityRole="alert">
        <Text style={styles.errorText} numberOfLines={horizontal ? 3 : 2}>
          {errorMessage}
        </Text>
        {onRetry ? (
          <GuardedPressable
            onPress={onRetry}
            style={styles.retry}
            accessibilityRole="button"
            accessibilityLabel={t('Thử tải thêm')}
          >
            <Text style={styles.retryText}>{t('Thử lại')}</Text>
          </GuardedPressable>
        ) : null}
      </View>
    );
  }

  return null;
}

const useStyles = makeStyles((c) => ({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing[4],
    paddingHorizontal: Spacing[5],
    gap: Spacing[2],
  },
  horizontal: {
    width: 140,
    paddingHorizontal: Spacing[2],
  },
  errorText: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.sm,
    textAlign: 'center',
  },
  retry: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing[5],
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: c.brand.link,
  },
  retryText: {
    color: c.brand.link,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.sm,
  },
}));

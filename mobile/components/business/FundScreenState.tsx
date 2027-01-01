import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { ErrorState } from '@/components/ui/ErrorState';
import { RoundIconButton } from '@/components/ui/RoundIconButton';
import { Spacing } from '@/design/tokens';
import { useTopInset } from '@/hooks/useTopInset';
import { resolveErrorMessage } from '@/lib/errors/resolveErrorMessage';
import { t } from '@/lib/i18n';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

interface FundScreenStateProps {
  /** Lỗi tải quỹ; null = đang tải */
  error?: unknown;
  /** Câu riêng thay cho câu của `error` (VD không phải chủ quỹ) */
  message?: string;
  onRetry?: () => unknown;
  onBack: () => void;
}

/** Màn của một quỹ khi chưa có dữ liệu: đang tải, hoặc lỗi kèm nút thử lại. Luôn có nút quay lại. */
export function FundScreenState({ error, message, onRetry, onBack }: FundScreenStateProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const text = message ?? (error ? resolveErrorMessage(error) : '');
  return (
    <View style={[styles.screen, { paddingTop: useTopInset() + Spacing[5] }]}>
      <RoundIconButton icon="chevron-back" label={t('Quay lại')} onPress={onBack} />
      <View style={styles.center}>
        {text ? (
          <ErrorState message={text} onRetry={onRetry} />
        ) : (
          <ActivityIndicator size="large" color={colors.brand.link} testID="fund-loading" />
        )}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: {
    flex: 1,
    paddingHorizontal: Spacing[5],
    backgroundColor: c.brand.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
  },
}));

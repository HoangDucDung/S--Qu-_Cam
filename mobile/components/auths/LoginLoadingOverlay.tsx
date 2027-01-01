import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { t } from '@/lib/i18n';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

export function LoginLoadingOverlay() {
  const styles = useStyles();
  const { colors } = useTheme();

  return (
    <View
      testID="login-loading-overlay"
      style={[StyleSheet.absoluteFill, styles.overlay]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('Đang đăng nhập...')}
      accessibilityViewIsModal
    >
      <ActivityIndicator size="large" color={colors.brand.onOverlay} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  overlay: {
    backgroundColor: colors.brand.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

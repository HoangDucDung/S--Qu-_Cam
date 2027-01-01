import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { Spacing, Typography } from '@/design/tokens';
import { useAppleReturn } from '@/hooks/auths/useAppleReturn';
import { t } from '@/lib/i18n';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

/** Màn chờ khi trình duyệt trả kết quả Apple về app (`soquy://auth/apple`). Xong là thay bằng màn kế tiếp. */
export default function AppleReturnScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  useAppleReturn();
  return (
    <View style={styles.screen}>
      <ActivityIndicator size="large" color={colors.brand.link} />
      <Text style={styles.text} accessibilityLiveRegion="polite">
        {t('Đang đăng nhập')}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[4],
    backgroundColor: c.brand.background,
  },
  text: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
  },
}));

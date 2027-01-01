import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProviderButton } from '@/components/auths/ProviderButton';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FundCardsArt } from '@/components/ui/FundCardsArt';
import { ErrorMessage, formatMessage } from '@/constants/errorMessage';
import { FontFamily, Radius, Spacing, Typography, displayLineHeight } from '@/design/tokens';
import { useSocialSignIn } from '@/hooks/auths/useSocialSignIn';
import { parseSignInNotice, type SignInNotice } from '@/lib/auth/signInNavigation';
import { PROVIDER_NAMES } from '@/lib/errors/resolveSignInError';
import { t } from '@/lib/i18n';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import type { AuthProvider } from '@/types/auths/AuthProvider';

const PROVIDERS: readonly AuthProvider[] = ['google', 'apple'];
/** Thân trắng đè lên phần cam */
const SHEET_OVERLAP = 30;

function noticeMessage(notice: SignInNotice): string {
  switch (notice) {
    case 'expired':
      return ErrorMessage.signIn.expired;
    case 'suspended':
      return ErrorMessage.auth.accountSuspended;
    case 'apple-failed':
      return formatMessage(ErrorMessage.signIn.failed, { provider: PROVIDER_NAMES.apple });
    case 'apple-retry':
      return ErrorMessage.signIn.appleRetry;
  }
}

/** Màn đăng nhập: hai nút Google / Apple dùng chung cho người mới và người cũ. Không có mật khẩu. */
export default function LoginScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ notice?: string }>();
  const { signIn, pendingProvider, error } = useSocialSignIn();

  const notice = parseSignInNotice(params.notice);
  const message = error?.message ?? (notice && !pendingProvider ? noticeMessage(notice) : '');

  const handlePress = (provider: AuthProvider) => {
    if (notice) router.setParams({ notice: undefined });
    return signIn(provider);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      bounces={false}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.hero, { paddingTop: insets.top + Spacing[6] }]}>
        <FundCardsArt ringColor={colors.brand.primary} />
        <Text style={styles.title} accessibilityRole="header">
          {t('Cả nhóm cùng biết tiền đi đâu')}
        </Text>
        <Text style={styles.subtitle}>{t('Sổ Quỹ chỉ ghi chép. Tiền vẫn nằm ở chủ quỹ của nhóm.')}</Text>
      </View>

      <View style={[styles.sheet, { paddingBottom: insets.bottom + Spacing[6] + Spacing[1] }]}>
        <ErrorBanner
          title={ErrorMessage.signIn.titleFailed}
          message={message}
          icon={error?.isNetwork ? 'cloud-offline-outline' : undefined}
        />
        <View style={styles.buttons}>
          {PROVIDERS.map((provider) => (
            <ProviderButton
              key={provider}
              provider={provider}
              onPress={() => handlePress(provider)}
              busy={pendingProvider === provider}
              disabled={pendingProvider !== null}
            />
          ))}
        </View>
        <Text style={styles.caption} accessibilityLiveRegion="polite">
          {pendingProvider
            ? t('Đang đăng nhập')
            : t('Không cần đặt mật khẩu. Người mới và người cũ dùng chung hai nút này.')}
        </Text>
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((c) => ({
  screen: {
    flex: 1,
    backgroundColor: c.brand.primary,
  },
  content: {
    flexGrow: 1,
  },
  hero: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing[5],
    paddingBottom: SHEET_OVERLAP + Spacing[6],
  },
  title: {
    maxWidth: 320,
    marginTop: Spacing[6],
    color: c.brand.onPrimary,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.authTitle,
    lineHeight: displayLineHeight(Typography.size.authTitle),
    textAlign: 'center',
  },
  subtitle: {
    maxWidth: 290,
    marginTop: Spacing[3],
    color: c.brand.onPrimary,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
    textAlign: 'center',
  },
  sheet: {
    marginTop: -SHEET_OVERLAP,
    paddingTop: 26,
    paddingHorizontal: Spacing[5],
    gap: Spacing[4],
    backgroundColor: c.brand.background,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
  },
  buttons: {
    gap: 10,
  },
  caption: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm,
    textAlign: 'center',
  },
}));

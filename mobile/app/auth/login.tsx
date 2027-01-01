import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DemoSignInButton } from '@/components/auths/DemoSignInButton';
import { LegalAgreementText } from '@/components/auths/LegalAgreementText';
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
  const forApple = (template: string) => formatMessage(template, { provider: PROVIDER_NAMES.apple });
  switch (notice) {
    case 'suspended':
      return ErrorMessage.auth.accountSuspended;
    case 'apple-failed':
      return forApple(ErrorMessage.signIn.failed);
    case 'apple-retry':
      return ErrorMessage.signIn.appleRetry;
    case 'apple-network':
      return ErrorMessage.signIn.network;
    case 'apple-unavailable':
      return forApple(ErrorMessage.signIn.providerUnavailable);
    case 'apple-invalid':
      return forApple(ErrorMessage.signIn.invalidToken);
    case 'register-failed':
      return ErrorMessage.auth.registrationFailed;
    case 'server-error':
      return ErrorMessage.system.server;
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
  const isNetworkError = error ? error.isNetwork : notice === 'apple-network';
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
          icon={isNetworkError ? 'cloud-offline-outline' : undefined}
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
          {__DEV__ ? <DemoSignInButton disabled={pendingProvider !== null} /> : null}
        </View>
        {pendingProvider ? (
          <Text style={styles.caption} accessibilityLiveRegion="polite">
            {t('Đang đăng nhập')}
          </Text>
        ) : null}
        <LegalAgreementText />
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
    marginTop: Spacing[2],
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

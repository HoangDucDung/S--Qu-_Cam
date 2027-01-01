import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChickScene } from '@/components/ui/ChickScene';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { GuardedPressable } from '@/components/ui/GuardedPressable';
import { OtpCodeInput, OTP_CODE_LENGTH } from '@/components/auths/OtpCodeInput';
import { useVerify2FALogin } from '@/hooks/auths/useVerify2FALogin';
import { resolveErrorMessage } from '@/lib/errors/resolveErrorMessage';
import { useTopInset } from '@/hooks/useTopInset';

import { Typography, Spacing, Radius, FontFamily } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { STICKER_BORDER, stickerShadow } from '@/theme/controls';
import { t } from '@/lib/i18n';

/**
 * Xác thực 2 lớp khi đăng nhập: máy chủ đã gửi mã 6 số qua email lúc bấm Đăng nhập.
 * Muốn nhận mã mới → quay lại Đăng nhập (máy chủ gửi mã khi kiểm tra mật khẩu, không có API gửi lại riêng).
 */
export default function Verify2faScreen() {
  const styles = useStyles();
  const topInset = useTopInset();
  const { email } = useLocalSearchParams<{ email?: string }>();
  const [code, setCode] = useState('');
  const verify = useVerify2FALogin();
  const canSubmit = !!email && code.length === OTP_CODE_LENGTH;

  const handleChangeCode = (value: string) => {
    if (verify.isError) verify.reset();
    setCode(value);
  };

  return (
    // Không chừa cạnh trên: nội dung tự cộng inset trên
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: topInset + Spacing[6] }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>

            {/* Gà con ló đầu thay logo (B+) */}
            <View style={styles.logoSection}>
              <ChickScene variant="ride" width={CHICK_WIDTH} blob={false} testID="verify-2fa-chick" />
            </View>

            <View style={styles.cardContent}>
              <Text style={styles.title}>{t('Xác thực 2 lớp')}</Text>
              <Text style={styles.subtitle}>{t('Nhập mã 6 số vừa được gửi tới email của bạn.')}</Text>

              {email ? (
                <View style={styles.emailBox}>
                  <Text style={styles.emailLabel}>{t('Tài khoản')}</Text>
                  <Text style={styles.emailValue}>{email}</Text>
                </View>
              ) : null}

              {verify.isError ? <ErrorBanner message={resolveErrorMessage(verify.error)} /> : null}

              <OtpCodeInput value={code} onChange={handleChangeCode} editable={!verify.isPending} testID="verify-2fa-code" />

              <GuardedPressable
                onPress={() => verify.mutate({ email: email ?? '', code })}
                disabled={!canSubmit}
                busy={verify.isPending}
                style={({ pressed }) => [
                  styles.primaryButton,
                  (!canSubmit || verify.isPending) && styles.buttonDisabled,
                  pressed && styles.buttonPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={t('Xác nhận')}
              >
                <Text style={styles.primaryButtonText}>{verify.isPending ? t('Đang xác nhận...') : t('Xác nhận')}</Text>
              </GuardedPressable>

              <Pressable
                onPress={() => router.replace('/auth/login')}
                style={({ pressed }) => [styles.linkButton, pressed && styles.buttonPressed]}
                accessibilityRole="button"
                accessibilityLabel={t('Quay lại đăng nhập')}
              >
                <Text style={styles.linkText}>{t('Quay lại đăng nhập')}</Text>
              </Pressable>
            </View>

          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Bề ngang gà con ló đầu ở đầu màn */
const CHICK_WIDTH = 140;

const useStyles = makeStyles((c) => ({
  safeArea: {
    flex: 1,
    backgroundColor: c.auth.backgroundDark,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },

  // B+: nội dung nằm thẳng trên nền kem (không còn tấm thẻ tối nổi)
  card: {
    flex: 1,
  },

  logoSection: {
    alignItems: 'center',
    marginBottom: Spacing[3],
  },

  cardContent: {
    flex: 1,
    paddingHorizontal: Spacing[6],
    paddingBottom: Spacing[8],
  },

  title: {
    fontFamily: FontFamily.display,
    fontSize: Typography.size['2xl'],
    color: c.brand.primary,
    textAlign: 'center',
    marginBottom: Spacing[3],
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: Typography.size.sm,
    color: c.auth.text,
    textAlign: 'center',
    marginBottom: Spacing[6],
    opacity: 0.7,
  },

  emailBox: {
    backgroundColor: c.brand.surface,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    borderRadius: Radius.input,
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing[4],
    justifyContent: 'center',
    marginBottom: Spacing[5],
  },
  emailLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: Typography.size.xs,
    color: c.auth.inputPlaceholder,
    marginBottom: Spacing[1],
  },
  emailValue: {
    fontFamily: 'Inter_500Medium',
    fontSize: Typography.size.sm,
    color: c.auth.text,
  },

  primaryButton: {
    marginTop: Spacing[6],
    backgroundColor: c.auth.buttonPrimary,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    ...stickerShadow(c),
    borderRadius: Radius.full,
    height: Spacing.authButtonHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.icon,
    color: c.auth.onButtonPrimary,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  linkButton: {
    minHeight: Spacing.minTouchTarget,
    marginTop: Spacing[3],
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkText: {
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.icon,
    color: c.brand.primary,
  },
  buttonPressed: {
    opacity: 0.85,
  },
}));

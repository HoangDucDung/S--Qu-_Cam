import React, { useState } from 'react';
import { View, Text, KeyboardAvoidingView, Platform, Pressable, ScrollView, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Input } from '@/components/ui/Input';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { ChickScene } from '@/components/ui/ChickScene';
import { SocialLoginRow } from '@/components/auths/SocialLoginRow';
import { LoginLoadingOverlay } from '@/components/auths/LoginLoadingOverlay';
import { LegalConsentText } from '@/components/auths/LegalConsentText';
import { useAuth } from '@/hooks/auths/useAuth';
import { ErrorMessage } from '@/constants/errorMessage';
import { Typography, Spacing, Radius, FontFamily, displayLineHeight } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { STICKER_BORDER, stickerShadow } from '@/theme/controls';
import { useTheme } from '@/theme/useTheme';
import { t } from '@/lib/i18n';
import { LOGIN_IDENTIFIER_MAX_LENGTH, PASSWORD_MAX_LENGTH } from '@/constants/fieldLimits';
import { GuardedPressable } from '@/components/ui/GuardedPressable';

/**
 * Màn Đăng nhập — B+ "Sticker Pop × gà con" (artifact "B+ · Đăng nhập"):
 * đốm vàng + gà con nói lời chào · tên app + khẩu hiệu ·
 * ô nhập có nhãn viền mực · nút Đăng nhập màu chính (bóng cứng) · hàng Apple | Google (máy không hỗ trợ Apple: "Tiếp tục với Google") ·
 * dòng "Chưa có tài khoản? Đăng ký" ở đáy.
 */
export default function LoginScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const availableHeight = useWindowDimensions().height - insets.top - insets.bottom;
  const heroWidth = Math.min(209, Math.max(109, Math.round(179 + (availableHeight - 750) / 2)));
  // Về từ Quên mật khẩu → điền sẵn email vừa dùng
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(typeof params.email === 'string' ? params.email : '');
  const [password, setPassword] = useState('');
  const [identifierError, setIdentifierError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const { login, isLoading, isGoogleLoading, errorMessage, setErrorMessage } = useAuth();
  const isBusy = isLoading || isGoogleLoading;

  const handleLogin = () => {
    if (isBusy) return;
    let hasError = false;
    if (!email.trim()) {
      setIdentifierError(t('Vui lòng nhập email hoặc tên người dùng.'));
      hasError = true;
    }
    if (!password.trim()) {
      setPasswordError(t('Vui lòng nhập mật khẩu.'));
      hasError = true;
    }
    if (hasError) return;
    login({ email: email.trim(), password });
  };

  return (
    // Không chừa cạnh trên: đốm vàng tràn lên dưới thanh trạng thái; nội dung tự cộng insets.top
    <SafeAreaView testID="safe-area-view" style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.scroll, { paddingTop: insets.top + Spacing[2] }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Đốm vàng lớn phía sau gà con (trang trí) */}
          <View style={styles.heroBlob} pointerEvents="none" />

          <View style={styles.hero} testID="login-hero">
            <ChickScene
              variant="dream"
              width={heroWidth}
              bubble={ErrorMessage.chick.loginHello}
              bubbleSide="left"
              blob={false}
              testID="auth-chick-hero"
            />
            <Text style={styles.wordmark} accessibilityRole="header">
              {t('Sổ Quỹ')}
            </Text>
            <Text style={styles.tagline}>{t('Sổ thu chi của riêng bạn')}</Text>
          </View>

          {/* Form — không còn tấm thẻ: ô nhập sticker nằm thẳng trên nền kem */}
          <View testID="login-card" style={styles.form}>
            <ErrorBanner message={errorMessage || ''} />

            <Input
              id="login-identifier"
              label={t('Email hoặc tên đăng nhập')}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (identifierError) setIdentifierError(null);
                // Chỉ xoá khi đang có lỗi — tránh vẽ lại cả màn mỗi phím gõ
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder={t('Email hoặc tên người dùng')}
              maxLength={LOGIN_IDENTIFIER_MAX_LENGTH}
              placeholderTextColor={colors.auth.inputPlaceholder}
              autoCapitalize="none"
              // Khai báo loại nội dung + tắt tự sửa: thiếu thì iOS bật / tắt thanh gợi ý (AutoFill mật khẩu,
              // gợi ý từ) mỗi phím gõ → bàn phím nháy và nhảy liên tục
              autoComplete="username"
              textContentType="username"
              autoCorrect={false}
              spellCheck={false}
              returnKeyType="next"
              editable={!isBusy}
              error={identifierError ?? undefined}
              style={styles.inputText}
              containerStyle={styles.inputContainer}
              inputContainerStyle={styles.inputBox}
              inputContainerTestID="input-box-identifier"
            />

            <Input
              id="login-password"
              label={t('Mật khẩu')}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (passwordError) setPasswordError(null);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder={t('Mật khẩu')}
              placeholderTextColor={colors.auth.inputPlaceholder}
              isPassword
              autoComplete="current-password"
              maxLength={PASSWORD_MAX_LENGTH}
              textContentType="password"
              autoCorrect={false}
              eyeIconColor={colors.auth.text}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              editable={!isBusy}
              error={passwordError ?? undefined}
              style={styles.inputText}
              containerStyle={styles.inputContainer}
              inputContainerStyle={styles.inputBox}
            />

            <Pressable
              onPress={() => router.push('/auth/forgot-password')}
              disabled={isBusy}
              style={styles.forgotWrapper}
              hitSlop={10}
              accessibilityRole="button"
            >
              <Text style={styles.forgotText}>{t('Quên mật khẩu?')}</Text>
            </Pressable>

            <GuardedPressable
              testID="login-primary-button"
              onPress={handleLogin}
              busy={isBusy}
              style={({ pressed }) => [
                styles.primaryButton,
                isBusy && styles.buttonDisabled,
                pressed && styles.buttonPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={t('Đăng nhập')}
            >
              <Text style={styles.primaryButtonText}>
                {isBusy ? t('Đang đăng nhập...') : t('Đăng nhập')}
              </Text>
            </GuardedPressable>

            <SocialLoginRow disabled={isBusy} buttonStyle={styles.googleButton} />
          </View>

          <View style={styles.footer}>
            <Pressable
              testID="login-secondary-button"
              onPress={() => router.push('/auth/register')}
              disabled={isBusy}
              hitSlop={10}
              style={({ pressed }) => [styles.registerRow, isBusy && styles.buttonDisabled, pressed && styles.buttonPressed]}
              accessibilityRole="button"
              accessibilityLabel={t('Đăng ký')}
            >
              <Text style={styles.registerText}>
                {t('Chưa có tài khoản?')} <Text style={styles.registerLink}>{t('Đăng ký')}</Text>
              </Text>
            </Pressable>

            <LegalConsentText action={t('tiếp tục')} style={styles.legal} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {isBusy && <LoginLoadingOverlay />}
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const useStyles = makeStyles((c) => ({
  safeArea: {
    flex: 1,
    backgroundColor: c.auth.backgroundDark,
    overflow: 'hidden',
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing[6],
    paddingBottom: Spacing[2],
  },
  // Đốm vàng nhạt hình bầu dục tràn mép trên (B+)
  heroBlob: {
    position: 'absolute',
    left: -60,
    right: -60,
    top: -140,
    height: 420,
    borderRadius: 400,
    backgroundColor: c.brand.accentSoft,
  },
  hero: {
    alignItems: 'center',
  },
  wordmark: {
    color: c.brand.primary,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.authTitle,
    lineHeight: displayLineHeight(Typography.size.authTitle),
    marginTop: -Spacing[1],
  },
  tagline: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'Inter_600SemiBold',
    fontSize: Typography.size.sm,
  },

  form: {
    marginTop: Spacing[3],
    gap: Spacing[2],
  },
  inputContainer: {
    marginBottom: 0,
  },
  inputBox: {
    backgroundColor: c.brand.surface,
    borderColor: c.brand.ink,
    borderWidth: STICKER_BORDER,
    borderRadius: Radius.input,
    height: Spacing.authButtonHeight,
  },
  inputText: {
    color: c.auth.text,
    fontSize: Typography.size.base,
  },

  forgotWrapper: {
    alignSelf: 'flex-end',
  },
  forgotText: {
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.sm,
    color: c.brand.primary,
  },

  // Nút chính: viên thuốc màu chính + viền mực + bóng cứng
  primaryButton: {
    backgroundColor: c.auth.buttonPrimary,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    ...stickerShadow(c),
    borderRadius: Radius.full,
    height: Spacing.authButtonHeight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing[1],
  },
  primaryButtonText: {
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.base,
    color: c.auth.onButtonPrimary,
  },

  // Nút Apple / Google: viên thuốc viền mực (không bóng); Google nền trắng, Apple nền mực
  googleButton: {
    marginTop: 0,
    height: Spacing.authButtonHeight,
    borderRadius: Radius.full,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    shadowOpacity: 0,
    elevation: 0,
  },

  footer: {
    alignItems: 'center',
    // Sát nút Google hơn để dòng điều khoản không bị đẩy khỏi khung
    paddingTop: Spacing[1],
  },
  registerRow: {
    minHeight: Spacing.minTouchTarget,
    justifyContent: 'center',
  },
  registerText: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'Inter_500Medium',
    fontSize: Typography.size.sm,
  },
  registerLink: {
    color: c.brand.primary,
    fontFamily: 'Inter_700Bold',
  },
  legal: {
    marginTop: Spacing[2],
  },

  buttonDisabled: {
    opacity: 0.6,
  },
  buttonPressed: {
    opacity: 0.85,
  },
}));

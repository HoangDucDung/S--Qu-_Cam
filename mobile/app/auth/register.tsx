import React, { useState } from 'react';
import { View, Text, KeyboardAvoidingView, Platform, ScrollView, Pressable, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

// Service layer
import { useAuth } from '@/hooks/auths/useAuth';

// UI Components
import { Input } from '@/components/ui/Input';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { SocialLoginRow } from '@/components/auths/SocialLoginRow';
import { LoginLoadingOverlay } from '@/components/auths/LoginLoadingOverlay';

// Types & tokens
import type { RegisterFieldErrors } from '@/types/auths/RegisterFieldErrors';
import { ChickScene } from '@/components/ui/ChickScene';
import { ErrorMessage } from '@/constants/errorMessage';
import { LegalConsentText } from '@/components/auths/LegalConsentText';
import { Typography, Spacing, Radius, FontFamily, displayLineHeight } from '@/design/tokens';
import {
  EMPTY_REGISTER_ERRORS,
  REGISTER_FULL_NAME_MAX,
  hasRegisterErrors,
  validateRegisterForm,
} from '@/lib/format/registerForm';
import { makeStyles } from '@/theme/makeStyles';
import { STICKER_BORDER, stickerShadow, stickerSquare } from '@/theme/controls';
import { useTheme } from '@/theme/useTheme';
import { goBackOr } from '@/lib/navigation';
import { t } from '@/lib/i18n';
import { EMAIL_MAX_LENGTH, PASSWORD_MAX_LENGTH } from '@/constants/fieldLimits';
import { GuardedPressable } from '@/components/ui/GuardedPressable';

/**
 * Đăng ký — B+ "Sticker Pop × gà con" (cùng bộ với Đăng nhập): gà con + bong bóng chào,
 * tiêu đề Baloo, ô nhập có nhãn viền mực, nút chính + "Tiếp tục với Google", "Bạn đã có tài khoản?" ở đáy.
 * Trường: Email, Mật khẩu (bắt buộc) + Tên (không bắt buộc — bỏ trống thì máy chủ lấy
 * phần trước @ của email). Tên người dùng không hỏi nữa: máy chủ dùng email (đổi sau ở Hồ sơ nếu cần).
 */
export default function RegisterScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const availableHeight = useWindowDimensions().height - insets.top - insets.bottom;
  const heroWidth = Math.min(225, Math.max(108, Math.round(190 + (availableHeight - 750) * 0.7)));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');

  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>(EMPTY_REGISTER_ERRORS);

  // Toàn bộ logic API, error, loading và routing đều ở service layer
  const { register, isLoading: isBusy, isSocialLoading, errorMessage, setErrorMessage } = useAuth();

  const clearFieldError = (field: keyof RegisterFieldErrors): void => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
    setErrorMessage(null);
  };

  const handleRegister = (): void => {
    const nextErrors = validateRegisterForm({ email, password, fullName });
    if (hasRegisterErrors(nextErrors)) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors(EMPTY_REGISTER_ERRORS);
    setErrorMessage(null);

    const trimmedFullName = fullName.trim();
    register({
      email: email.trim(),
      password,
      ...(trimmedFullName ? { fullName: trimmedFullName } : {}),
    });
  };

  const goToLogin = (): void => goBackOr('/auth/login');

  return (
    // Không chừa cạnh trên: đốm vàng tràn lên dưới thanh trạng thái; nội dung tự cộng insets.top
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.scroll, { paddingTop: insets.top + Spacing[2] }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Đốm vàng nhạt tràn mép trên (trang trí, như Đăng nhập) */}
          <View style={styles.heroBlob} pointerEvents="none" />

          <Pressable
            onPress={goToLogin}
            disabled={isBusy}
            style={({ pressed }) => [
              styles.backButton,
              { top: insets.top + Spacing[1] },
              pressed && styles.buttonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={t('Quay lại')}
            testID="register-back"
          >
            <Ionicons name="chevron-back" size={22} color={colors.brand.textOnDark} />
          </Pressable>

          <View style={styles.hero}>
            <ChickScene
              variant="takoyaki"
              width={heroWidth}
              bubble={ErrorMessage.chick.registerHello}
              bubbleSide="right"
              blob={false}
              testID="register-chick-hero"
            />
            <Text style={styles.title} accessibilityRole="header">
              {t('Đăng ký')}
            </Text>
            <Text style={styles.tagline}>{t('Tạo sổ thu chi của bạn')}</Text>
          </View>

          {/* Form — ô nhập sticker nằm thẳng trên nền kem */}
          <View testID="register-card" style={styles.form}>
            <ErrorBanner message={errorMessage || ''} />

            <Input
              id="register-email"
              label="Email"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                clearFieldError('email');
              }}
              placeholder="Email"
              maxLength={EMAIL_MAX_LENGTH}
              placeholderTextColor={colors.auth.inputPlaceholder}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              autoCorrect={false}
              spellCheck={false}
              returnKeyType="next"
              editable={!isBusy}
              error={fieldErrors.email || undefined}
              style={styles.inputText}
              containerStyle={styles.inputContainer}
              inputContainerStyle={styles.inputBox}
              inputContainerTestID="register-input-box-email"
            />

            <Input
              id="register-password"
              label={t('Mật khẩu')}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                clearFieldError('password');
              }}
              placeholder={t('Mật khẩu')}
              placeholderTextColor={colors.auth.inputPlaceholder}
              isPassword
              eyeIconColor={colors.auth.text}
              autoComplete="new-password"
              maxLength={PASSWORD_MAX_LENGTH}
              textContentType="newPassword"
              autoCorrect={false}
              returnKeyType="next"
              editable={!isBusy}
              error={fieldErrors.password || undefined}
              style={styles.inputText}
              containerStyle={styles.inputContainer}
              inputContainerStyle={styles.inputBox}
            />

            {/* Tên — không bắt buộc */}
            <Input
              id="register-fullname"
              label={t('Tên của bạn (không bắt buộc)')}
              value={fullName}
              onChangeText={(text) => {
                setFullName(text);
                clearFieldError('fullName');
              }}
              placeholder={t('Tên của bạn (không bắt buộc)')}
              placeholderTextColor={colors.auth.inputPlaceholder}
              autoCapitalize="words"
              autoComplete="name"
              maxLength={REGISTER_FULL_NAME_MAX}
              returnKeyType="done"
              onSubmitEditing={handleRegister}
              editable={!isBusy}
              error={fieldErrors.fullName || undefined}
              style={styles.inputText}
              containerStyle={styles.inputContainer}
              inputContainerStyle={styles.inputBox}
              inputContainerTestID="register-input-box-fullname"
            />

            <GuardedPressable
              onPress={handleRegister}
              busy={isBusy}
              style={({ pressed }) => [
                styles.primaryButton,
                isBusy && styles.buttonDisabled,
                pressed && styles.buttonPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={t('Đăng ký')}
              testID="register-primary-button"
            >
              <Text style={styles.primaryButtonText}>
                {isBusy && !isSocialLoading ? t('Đang đăng ký...') : t('Đăng ký')}
              </Text>
            </GuardedPressable>

            <SocialLoginRow disabled={isBusy} buttonStyle={styles.googleButton} />
          </View>

          <View style={styles.footer}>
            <Pressable
              onPress={goToLogin}
              disabled={isBusy}
              hitSlop={10}
              style={styles.loginRow}
              accessibilityRole="button"
              accessibilityLabel={t('Đăng nhập')}
            >
              <Text style={styles.footerText}>
                {t('Bạn đã có tài khoản?')} <Text style={styles.footerLink}>{t('Đăng nhập')}</Text>
              </Text>
            </Pressable>

            <LegalConsentText action={t('đăng ký')} style={styles.legal} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {isSocialLoading && <LoginLoadingOverlay />}
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// Styles — B+ "Sticker Pop × gà con", cùng bộ với màn Đăng nhập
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
  heroBlob: {
    position: 'absolute',
    left: -60,
    right: -60,
    top: -140,
    height: 420,
    borderRadius: 400,
    backgroundColor: c.brand.accentSoft,
  },
  backButton: {
    ...stickerSquare(c, Spacing.minTouchTarget),
    position: 'absolute',
    left: Spacing[6],
    zIndex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    alignItems: 'center',
  },
  title: {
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
    paddingTop: Spacing[1],
  },
  loginRow: {
    minHeight: Spacing.minTouchTarget,
    justifyContent: 'center',
  },
  footerText: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'Inter_500Medium',
    fontSize: Typography.size.sm,
  },
  footerLink: {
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

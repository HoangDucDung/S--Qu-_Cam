import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, KeyboardAvoidingView, Platform, ScrollView, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChickScene } from '@/components/ui/ChickScene';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { GuardedPressable } from '@/components/ui/GuardedPressable';
import { Input } from '@/components/ui/Input';
import { OtpCodeInput, OTP_CODE_LENGTH } from '@/components/auths/OtpCodeInput';
import { ErrorMessage } from '@/constants/errorMessage';
import { Typography, Spacing, Radius, FontFamily } from '@/design/tokens';
import { useForgotPassword } from '@/hooks/auths/useForgotPassword';
import { useTopInset } from '@/hooks/useTopInset';
import { hasErrorCode, resolveErrorMessage } from '@/lib/errors/resolveErrorMessage';
import { isValidEmail } from '@/lib/format/email';
import { t } from '@/lib/i18n';
import { EMAIL_MAX_LENGTH } from '@/constants/fieldLimits';
import { goBackOr } from '@/lib/navigation';
import { ErrorCode } from '@/constants/errorCode';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { STICKER_BORDER, glassPill, stickerShadow, stickerSquare } from '@/theme/controls';

/** Giây phải chờ trước khi gửi lại mã */
export const RESEND_COOLDOWN_SECONDS = 30;

type Step = 'email' | 'code' | 'done';

/**
 * Quên mật khẩu — 3 bước trên một màn: Nhập email → Nhập mã 6 số → Đã gửi mật khẩu mới.
 * Máy chủ không cho biết email có tài khoản hay không → gửi mã xong luôn sang bước Nhập mã.
 */
export default function ForgotPasswordScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const topInset = useTopInset();
  const contentTop = topInset + Spacing[4];
  const { request, verify } = useForgotPassword();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startCountdown = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setCountdown(RESEND_COOLDOWN_SECONDS);
    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          timerRef.current = null;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  const trimmedEmail = email.trim();

  const sendCode = async () => {
    setErrorMessage(null);
    try {
      await request.mutateAsync(trimmedEmail);
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error));
      return false;
    }
    setCode('');
    startCountdown();
    return true;
  };

  const handleSubmitEmail = async () => {
    if (!trimmedEmail) {
      setEmailError(ErrorMessage.register.emailRequired);
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      setEmailError(ErrorMessage.register.emailInvalid);
      return;
    }
    if (await sendCode()) setStep('code');
  };

  const handleSubmitCode = async () => {
    if (code.length < OTP_CODE_LENGTH) return;
    setErrorMessage(null);
    try {
      await verify.mutateAsync({ email: trimmedEmail, code });
      setStep('done');
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error));
      // Mã sai / bị huỷ → xoá ô để nhập lại
      if (
        hasErrorCode(error, ErrorCode.auth.passwordResetCodeInvalid) ||
        hasErrorCode(error, ErrorCode.auth.passwordResetTooManyAttempts)
      ) {
        setCode('');
      }
    }
  };

  const handleChangeEmail = () => {
    setErrorMessage(null);
    setCode('');
    setStep('email');
  };

  const goToLogin = () => router.replace({ pathname: '/auth/login', params: { email: trimmedEmail } });

  const codeReady = code.length === OTP_CODE_LENGTH;

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: contentTop }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            testID="forgot-back"
            accessibilityRole="button"
            accessibilityLabel={t('Quay lại')}
            onPress={step === 'done' ? goToLogin : () => goBackOr('/auth/login')}
            style={({ pressed }) => [
              styles.backButton,
              { top: topInset + Spacing[1] },
              pressed && styles.buttonPressed,
            ]}
          >
            <Ionicons name="chevron-back" size={22} color={colors.brand.textOnDark} />
          </Pressable>
          {/* Gà con ở đầu màn — cùng cỡ / vị trí màn Xác thực email */}
          <View style={styles.chick}>
            <ChickScene variant="ride" width={CHICK_WIDTH} blob={false} testID="forgot-chick" />
          </View>

          {step === 'email' && (
            <View style={styles.section} testID="forgot-step-email">
              <Text style={styles.title} accessibilityRole="header">{t('Quên mật khẩu')}</Text>
              <Text style={styles.subtitle}>
                {t('Nhập email đã đăng ký, chúng tôi sẽ gửi mã xác nhận 6 số tới hộp thư của bạn.')}
              </Text>

              <Input
                id="forgot-email"
                label={t('Email')}
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (emailError) setEmailError(null);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder={t('Email')}
                maxLength={EMAIL_MAX_LENGTH}
                placeholderTextColor={colors.auth.inputPlaceholder}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
                autoCorrect={false}
                spellCheck={false}
                returnKeyType="send"
                onSubmitEditing={handleSubmitEmail}
                editable={!request.isPending}
                error={emailError ?? undefined}
                style={styles.inputText}
                containerStyle={styles.inputContainer}
                inputContainerStyle={styles.inputBox}
                inputContainerTestID="forgot-email-box"
              />

              <View style={styles.errorWrapper}>
                <ErrorBanner message={errorMessage || ''} />
              </View>

              <GuardedPressable
                testID="forgot-send-code"
                onPress={handleSubmitEmail}
                style={styles.primaryBtn}
                accessibilityRole="button"
                accessibilityLabel={t('Gửi mã')}
              >
                <Text style={styles.primaryBtnText}>{request.isPending ? t('Đang gửi...') : t('Gửi mã')}</Text>
              </GuardedPressable>

              <View style={styles.footer}>
                <Text style={styles.footerText}>{t('Nhớ ra rồi?')} </Text>
                <Pressable
                  onPress={() => goBackOr('/auth/login')}
                  accessibilityRole="button"
                  accessibilityLabel={t('Đăng nhập')}
                  hitSlop={Spacing[3]}
                >
                  <Text style={styles.footerLink}>{t('Đăng nhập')}</Text>
                </Pressable>
              </View>
            </View>
          )}

          {step === 'code' && (
            <View style={styles.section} testID="forgot-step-code">
              <Text style={styles.title} accessibilityRole="header">{t('Nhập mã xác nhận')}</Text>
              <Text style={styles.subtitle}>
                {t('Mã 6 số đã được gửi đến')}{'\n'}
                <Text style={styles.emailHighlight}>{trimmedEmail}</Text>
              </Text>

              <OtpCodeInput
                value={code}
                onChange={(value) => {
                  setCode(value);
                  if (errorMessage) setErrorMessage(null);
                }}
                editable={!verify.isPending}
                testID="forgot-code-input"
              />

              <View style={styles.errorWrapper}>
                <ErrorBanner message={errorMessage || ''} />
              </View>

              <Text style={styles.hint}>
                {t('Nếu email đã đăng ký, mã sẽ tới trong ít phút (kiểm tra cả thư rác). Nhập đúng mã, chúng tôi sẽ gửi mật khẩu mới qua email.')}
              </Text>

              <GuardedPressable
                testID="forgot-verify-code"
                onPress={handleSubmitCode}
                disabled={!codeReady}
                style={[styles.primaryBtn, !codeReady && styles.primaryBtnDisabled]}
                accessibilityRole="button"
                accessibilityLabel={t('Xác nhận')}
              >
                <Text style={styles.primaryBtnText}>{verify.isPending ? t('Đang xác nhận...') : t('Xác nhận')}</Text>
              </GuardedPressable>

              <View style={styles.resendRow}>
                {countdown > 0 ? (
                  <View style={styles.countdownContainer}>
                    <Text style={styles.countdownLabel}>{t('Gửi lại sau')} </Text>
                    <View style={styles.countdownBadge}>
                      <Text style={styles.countdownValue}>{countdown}s</Text>
                    </View>
                  </View>
                ) : (
                  <GuardedPressable
                    testID="forgot-resend"
                    onPress={sendCode}
                    style={styles.secondaryBtn}
                    accessibilityRole="button"
                    accessibilityLabel={t('Gửi lại mã')}
                  >
                    <Text style={styles.secondaryBtnText}>{request.isPending ? t('Đang gửi...') : t('Gửi lại mã')}</Text>
                  </GuardedPressable>
                )}
              </View>

              <Pressable
                onPress={handleChangeEmail}
                accessibilityRole="button"
                accessibilityLabel={t('Đổi email')}
                hitSlop={Spacing[3]}
                style={styles.linkBtn}
              >
                <Text style={styles.footerLink}>{t('Đổi email')}</Text>
              </Pressable>
            </View>
          )}

          {step === 'done' && (
            <View style={styles.section} testID="forgot-step-done">
              <Text style={styles.title} accessibilityRole="header">{t('Đã gửi mật khẩu mới')}</Text>
              <Text style={styles.subtitle}>
                {t('Mật khẩu mới đã được gửi tới')}{'\n'}
                <Text style={styles.emailHighlight}>{trimmedEmail}</Text>
              </Text>
              <View style={styles.tipCard}>
                <Text style={styles.tipText}>
                  {t('Đăng nhập bằng mật khẩu này, rồi vào Hồ sơ → Đổi mật khẩu để đặt mật khẩu dễ nhớ hơn.')}
                </Text>
              </View>
              <Pressable
                testID="forgot-back-to-login"
                onPress={goToLogin}
                style={styles.primaryBtn}
                accessibilityRole="button"
                accessibilityLabel={t('Về đăng nhập')}
              >
                <Text style={styles.primaryBtnText}>{t('Về đăng nhập')}</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Bề ngang gà con ở đầu màn (= màn Xác thực email) */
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
    paddingHorizontal: Spacing[6],
    paddingBottom: Spacing[8],
  },
  backButton: {
    ...stickerSquare(c, Spacing.minTouchTarget),
    position: 'absolute',
    left: Spacing[6],
    zIndex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  chick: {
    alignItems: 'center',
    marginBottom: Spacing[3],
  },
  section: {
    width: '100%',
    alignItems: 'center',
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
    lineHeight: Typography.lineHeight.sm,
    color: c.auth.text,
    textAlign: 'center',
    opacity: 0.8,
    marginBottom: Spacing[6],
  },
  emailHighlight: {
    fontFamily: 'Inter_700Bold',
    color: c.auth.accentText,
  },
  // Ô nhập giống màn Đăng nhập: cao bằng nút, mặt kem viền mực
  inputContainer: {
    width: '100%',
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
  errorWrapper: {
    width: '100%',
    marginTop: Spacing[4],
  },
  hint: {
    fontFamily: 'Inter_400Regular',
    fontSize: Typography.size.xs,
    lineHeight: Typography.lineHeight.xs,
    color: c.textHint,
    textAlign: 'center',
    marginVertical: Spacing[4],
  },
  primaryBtn: {
    width: '100%',
    marginTop: Spacing[1],
    backgroundColor: c.auth.buttonPrimary,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    ...stickerShadow(c),
    borderRadius: Radius.full,
    height: Spacing.authButtonHeight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing[5],
  },
  primaryBtnDisabled: {
    opacity: 0.5,
  },
  primaryBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.icon,
    color: c.auth.onButtonPrimary,
  },
  resendRow: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: Spacing.minTouchTarget,
    marginBottom: Spacing[3],
  },
  secondaryBtn: {
    ...glassPill(c),
    minHeight: Spacing.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: Spacing[5],
  },
  secondaryBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.sm,
    color: c.auth.accentText,
  },
  countdownContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[1],
  },
  countdownLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: Typography.size.sm,
    color: c.auth.text,
    opacity: 0.7,
  },
  countdownBadge: {
    backgroundColor: c.brand.accentSoft,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[2],
    paddingVertical: Spacing[1],
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    minWidth: Spacing[10],
    alignItems: 'center',
  },
  countdownValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.sm,
    color: c.auth.accentText,
  },
  linkBtn: {
    minHeight: Spacing.minTouchTarget,
    justifyContent: 'center',
  },
  tipCard: {
    width: '100%',
    backgroundColor: c.brand.accentSoft,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    borderRadius: Radius.xl,
    padding: Spacing[4],
    marginBottom: Spacing[6],
  },
  tipText: {
    fontFamily: 'Inter_400Regular',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm,
    color: c.auth.text,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontFamily: 'Inter_400Regular',
    fontSize: Typography.size.sm,
    color: c.auth.text,
  },
  footerLink: {
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.sm,
    color: c.brand.primary,
  },
}));

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  Pressable,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTopInset } from '@/hooks/useTopInset';
import { ChickScene } from '@/components/ui/ChickScene';
import { Typography, Spacing, Radius, FontFamily } from '@/design/tokens';

// UI Components
import { ErrorBanner } from '@/components/ui/ErrorBanner';

// Service layer
import { useAuth } from '@/hooks/auths/useAuth';
import { makeStyles } from '@/theme/makeStyles';
import { STICKER_BORDER, glassPill, stickerShadow } from '@/theme/controls';
import { t } from '@/lib/i18n';
import { GuardedPressable } from '@/components/ui/GuardedPressable';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 30;

export default function VerifyEmailScreen() {
  const styles = useStyles();
  const contentTop = useTopInset() + Spacing[4];
  const { email } = useLocalSearchParams<{ email: string }>();
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef<(React.ComponentRef<typeof TextInput> | null)[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { verifyEmail, resendOtp, isVerifying, isResending, errorMessage, setErrorMessage } = useAuth();

  const otpValue = otp.join('');

  // Bắt đầu đếm ngược
  const startCountdown = useCallback(() => {
    setCountdown(RESEND_COOLDOWN);
    setCanResend(false);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  // Tự động bắt đầu đếm lúc mount
  useEffect(() => {
    startCountdown();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [startCountdown]);

  const handleChangeText = (text: string, index: number) => {
    setErrorMessage(null);
    const digit = text.replace(/[^0-9]/g, '').slice(-1);
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);
    if (digit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      const newOtp = [...otp];
      newOtp[index - 1] = '';
      setOtp(newOtp);
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = () => {
    if (otpValue.length < OTP_LENGTH) return;
    if (!email) {
      setErrorMessage(t('Không tìm thấy địa chỉ email để xác thực.'));
      return;
    }
    verifyEmail({ email, token: otpValue });
  };

  const handleResend = () => {
    if (!canResend || !email) return;
    setOtp(Array(OTP_LENGTH).fill(''));
    inputRefs.current[0]?.focus();
    resendOtp(email);
    startCountdown();
  };

  return (
    // Số đo Figma (cardTopOffset 98) tính từ MÉP TRÊN màn → không chừa cạnh trên bằng SafeAreaView
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={[styles.content, { paddingTop: contentTop }]}>
          <View style={styles.card}>

            {/* Gà con ló đầu thay logo (B+) */}
            <View style={styles.logoSection}>
              <ChickScene variant="ride" width={CHICK_WIDTH} blob={false} testID="verify-email-chick" />
            </View>

            <ScrollView
              contentContainerStyle={styles.cardContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Header */}
              <Text style={styles.title}>{t('Xác thực Email')}</Text>
              <Text style={styles.subtitle}>
                {t('Mã OTP 6 số đã được gửi đến')}{'\n'}
                <Text style={styles.emailHighlight}>{email}</Text>
              </Text>

              {/* OTP Boxes */}
              <View style={styles.otpContainer}>
                {otp.map((digit, index) => (
                  <Pressable
                    key={index}
                    onPress={() => inputRefs.current[index]?.focus()}
                  >
                    <TextInput
                      ref={(ref) => { inputRefs.current[index] = ref; }}
                      style={[styles.otpBox, digit ? styles.otpBoxFilled : null]}
                      value={digit}
                      onChangeText={(text) => handleChangeText(text, index)}
                      onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
                      keyboardType="number-pad"
                      maxLength={1}
                      selectTextOnFocus
                      editable={!isVerifying && !isResending}
                      caretHidden
                      accessibilityLabel={t('Chữ số {v0} của mã OTP', { v0: index + 1 })}
                    />
                  </Pressable>
                ))}
              </View>

              {/* Error */}
              <View style={styles.errorWrapper}>
                <ErrorBanner message={errorMessage || ''} />
              </View>

              {/* Hint */}
              <Text style={styles.hint}>
                {t('Chúng tôi vừa gửi mã xác thực 6 số tới email {email}. Vui lòng kiểm tra hộp thư (kể cả thư rác) để lấy mã.', { email })}
              </Text>

              {/* Submit */}
              <GuardedPressable
                id="verify-otp-btn"
                onPress={handleSubmit}
                busy={isVerifying}
                style={[
                  styles.submitBtn,
                  (otpValue.length < OTP_LENGTH && !isVerifying) && styles.submitBtnDisabled,
                ]}
                accessibilityRole="button"
                accessibilityLabel={t('Xác nhận OTP')}
              >
                <Text style={styles.submitBtnText}>
                  {isVerifying ? t('Đang xác thực...') : t('Xác nhận OTP')}
                </Text>
              </GuardedPressable>

              {/* Resend OTP */}
              <View style={styles.resendContainer}>
                {canResend ? (
                  <GuardedPressable
                    onPress={handleResend}
                    busy={isResending}
                    style={({ pressed }) => [styles.resendBtn, pressed && styles.resendBtnPressed]}
                  >
                    <Text style={styles.resendText}>
                      {isResending ? t('Đang gửi...') : t('Gửi lại mã OTP')}
                    </Text>
                  </GuardedPressable>
                ) : (
                  <View style={styles.countdownContainer}>
                    <Text style={styles.countdownLabel}>{t('Gửi lại sau')} </Text>
                    <View style={styles.countdownBadge}>
                      <Text style={styles.countdownValue}>{countdown}s</Text>
                    </View>
                  </View>
                )}
              </View>

              {/* Footer */}
              <View style={styles.footer}>
                <Text style={styles.footerText}>{t('Quay lại?')} </Text>
                <Pressable
                  onPress={() => router.replace('/auth/login')}
                  accessibilityRole="button"
                  accessibilityLabel={t('Đăng nhập')}
                >
                  <Text style={styles.footerLink}>{t('Đăng nhập')}</Text>
                </Pressable>
              </View>
            </ScrollView>

          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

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
    flex: 1,
    // paddingTop = topSpacing(cardTopOffset, insets.top, …) khi render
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
    flexGrow: 1,
    paddingHorizontal: Spacing[6],
    paddingBottom: Spacing[8],
    alignItems: 'center',
  },

  // Header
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
    opacity: 0.7,
    marginBottom: Spacing[6],
  },
  emailHighlight: {
    fontFamily: 'Inter_700Bold',
    color: c.auth.accentText,
    opacity: 1,
  },

  // OTP Boxes
  otpContainer: {
    flexDirection: 'row',
    gap: Spacing[3],
    justifyContent: 'center',
    marginBottom: Spacing[6],
  },
  otpBox: {
    width: 44,
    height: 50,
    borderRadius: Radius.input,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    backgroundColor: c.brand.surface,
    color: c.auth.text,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.xl,
    textAlign: 'center',
  },
  otpBoxFilled: {
    backgroundColor: c.brand.accentSoft,
  },

  // Error
  errorWrapper: {
    width: '100%',
    marginBottom: Spacing[4],
  },

  // Hint
  hint: {
    fontFamily: 'Inter_400Regular',
    fontSize: Typography.size.xs,
    color: c.textHint,
    textAlign: 'center',
    lineHeight: Typography.lineHeight.xs,
    marginBottom: Spacing[5],
  },

  // Submit
  submitBtn: {
    width: '100%',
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
  submitBtnDisabled: {
    opacity: 0.5,
  },
  submitBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.icon,
    color: c.auth.onButtonPrimary,
  },

  // Resend
  resendContainer: {
    alignItems: 'center',
    marginBottom: Spacing[8],
    minHeight: Spacing[10],
    justifyContent: 'center',
  },
  resendBtn: {
    ...glassPill(c),
    minHeight: Spacing.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: Spacing[5],
  },
  resendBtnPressed: {
    opacity: 0.7,
  },
  resendText: {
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

  // Footer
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

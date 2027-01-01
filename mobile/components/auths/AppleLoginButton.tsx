import React from 'react';
import { Image, Text } from 'react-native';
import { Spacing, Typography } from '@/design/tokens';
import { GuardedPressable } from '@/components/ui/GuardedPressable';
import { useAuth } from '@/hooks/auths/useAuth';
import { AppleAuthentication, AppleSignInCanceledError, signInWithApple } from '@/lib/auth/appleAuthentication';
import { ErrorMessage } from '@/constants/errorMessage';
import { useTheme } from '@/theme/useTheme';
import { makeStyles } from '@/theme/makeStyles';
import { t } from '@/lib/i18n';
import { showToast } from '@/lib/notify';

export function AppleLoginButton({ disabled = false }: { disabled?: boolean }): React.ReactElement | null {
  const styles = useStyles();
  const { isDark } = useTheme();
  const { appleLogin, isAppleLoading, setErrorMessage } = useAuth();
  if (!AppleAuthentication) return null;

  const handlePress = async (): Promise<void> => {
    try {
      setErrorMessage(null);
      appleLogin(await signInWithApple());
    } catch (error: unknown) {
      if (error instanceof AppleSignInCanceledError) return;
      const message = (error as { message?: string })?.message;
      showToast(
        message === 'Apple sign-in unavailable' ? ErrorMessage.auth.appleSignInUnavailable : ErrorMessage.auth.appleSignInFailed
      );
    }
  };

  const label = t('Tiếp tục với Apple');
  const logo = isDark ? require('@/assets/apple-sign-in/black.png') : require('@/assets/apple-sign-in/white.png');
  return (
    <GuardedPressable
      testID="apple-login-button"
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      busy={isAppleLoading}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.button,
        isDark && styles.darkButton,
        pressed && styles.pressed,
        (disabled || isAppleLoading) && styles.disabled,
      ]}
    >
      <Image source={logo} accessible={false} style={styles.logo} />
      <Text style={[styles.label, isDark && styles.darkLabel]} numberOfLines={1} adjustsFontSizeToFit>
        {label}
      </Text>
    </GuardedPressable>
  );
}

const useStyles = makeStyles((c) => ({
  button: {
    backgroundColor: c.black,
    width: '100%',
    height: Spacing.authButtonHeight,
    borderRadius: Spacing.authButtonHeight / 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: Spacing[3],
  },
  // Tệp Apple 117×132 đã gồm khoảng đệm quanh biểu tượng.
  logo: { width: Spacing.authButtonHeight * (117 / 132), height: Spacing.authButtonHeight },
  label: { color: c.white, flexShrink: 1, fontFamily: 'Inter_600SemiBold', fontSize: Typography.size.base },
  darkButton: { backgroundColor: c.white },
  darkLabel: { color: c.black },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
}));

import React from 'react';
import { ActivityIndicator, Image, Text } from 'react-native';
import { GuardedPressable } from '@/components/ui/GuardedPressable';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { t } from '@/lib/i18n';
import { PROVIDER_NAMES } from '@/lib/errors/resolveSignInError';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import type { AuthProvider } from '@/types/auths/AuthProvider';

interface ProviderButtonProps {
  provider: AuthProvider;
  /** Trả Promise → nút khoá tới khi xong */
  onPress: () => unknown;
  /** Đang đăng nhập bằng chính nút này → vòng xoay */
  busy?: boolean;
  /** Khoá vì nút kia đang chạy */
  disabled?: boolean;
}

const LOGOS = {
  google: require('@/assets/google-g.png'),
  // Tệp chính thức của Apple, 117×132 đã gồm khoảng đệm quanh biểu tượng
  apple: require('@/assets/apple-sign-in/white.png'),
} as const;

/** Nút "Tiếp tục với Google" (trắng, viền) / "Tiếp tục với Apple" (nền đen theo quy định của Apple) */
export function ProviderButton({ provider, onPress, busy = false, disabled = false }: ProviderButtonProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const isApple = provider === 'apple';
  const label = t('Tiếp tục với {provider}', { provider: PROVIDER_NAMES[provider] });
  return (
    <GuardedPressable
      onPress={onPress}
      busy={busy}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={`sign-in-${provider}`}
      style={({ pressed }) => [
        styles.button,
        isApple ? styles.apple : styles.google,
        pressed && styles.pressed,
        (busy || disabled) && styles.locked,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={isApple ? colors.brand.onInk : colors.brand.link} />
      ) : (
        <Image source={LOGOS[provider]} accessible={false} style={isApple ? styles.appleLogo : styles.googleLogo} />
      )}
      <Text style={[styles.label, isApple && styles.appleLabel]}>{label}</Text>
    </GuardedPressable>
  );
}

const APPLE_LOGO_HEIGHT = 48;

const useStyles = makeStyles((c) => ({
  button: {
    minHeight: Spacing.buttonHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[3],
    paddingHorizontal: Spacing[5],
    borderRadius: Radius.full,
    borderWidth: 1.5,
  },
  google: {
    backgroundColor: c.brand.surface,
    borderColor: c.brand.border,
  },
  apple: {
    backgroundColor: c.brand.ink,
    borderColor: c.brand.ink,
  },
  googleLogo: {
    width: 20,
    height: 20,
  },
  // Trừ phần đệm có sẵn trong tệp để biểu tượng cách chữ bằng nút Google
  appleLogo: {
    height: APPLE_LOGO_HEIGHT,
    width: APPLE_LOGO_HEIGHT * (117 / 132),
    marginHorizontal: -Spacing[3],
  },
  label: {
    flexShrink: 1,
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.md,
    lineHeight: Typography.lineHeight.md,
    textAlign: 'center',
  },
  appleLabel: {
    color: c.brand.onInk,
  },
  pressed: {
    opacity: 0.85,
  },
  locked: {
    opacity: 0.7,
  },
}));

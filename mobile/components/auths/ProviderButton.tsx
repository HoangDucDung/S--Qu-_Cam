import React from 'react';
import { ActivityIndicator, Image, Text } from 'react-native';
import Svg, { Path } from 'react-native-svg';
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

/** Biểu tượng Apple dạng nét vẽ, nền trong suốt: tệp PNG của Apple có nền đen, lộ ô vuông trên nút màu mực */
const APPLE_LOGO =
  'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701';
const LOGO_SIZE = 22;

/** Nút "Tiếp tục với Google" (trắng, viền) / "Tiếp tục với Apple" (nền mực) */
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
      ) : isApple ? (
        <Svg width={LOGO_SIZE} height={LOGO_SIZE} viewBox="0 0 24 24">
          <Path d={APPLE_LOGO} fill={colors.brand.onInk} />
        </Svg>
      ) : (
        <Image source={require('@/assets/google-g.png')} accessible={false} style={styles.googleLogo} />
      )}
      <Text style={[styles.label, isApple && styles.appleLabel]}>{label}</Text>
    </GuardedPressable>
  );
}

const useStyles = makeStyles((c) => ({
  button: {
    minHeight: Spacing.buttonHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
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
    width: LOGO_SIZE,
    height: LOGO_SIZE,
  },
  label: {
    flexShrink: 1,
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_700Bold',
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

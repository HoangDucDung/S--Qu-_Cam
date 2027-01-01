import React from 'react';
import { Text, ActivityIndicator, type ViewStyle, type TextStyle } from 'react-native';
import { GuardedPressable, type GuardedPressableProps } from '@/components/ui/GuardedPressable';
import { Typography, Spacing, Radius } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

/** Chặn bấm hai lần: `onPress` trả Promise → khoá tới khi xong (xem `GuardedPressable`) */
export interface ButtonProps extends Omit<GuardedPressableProps, 'style' | 'busy'> {
  /** Text to display */
  title: string;
  /** Variants for different styles */
  variant?: 'primary' | 'dark' | 'outline' | 'ghost';
  /** Show loading spinner */
  isLoading?: boolean;
  /** Chữ cạnh vòng xoay khi `isLoading` (VD "Đang tạo tài khoản"). Bỏ trống → chỉ vòng xoay */
  loadingTitle?: string;
  /** Custom container style */
  style?: ViewStyle | ViewStyle[];
  /** Custom text style */
  textStyle?: TextStyle | TextStyle[];
  /** Optional icon to show before text */
  icon?: React.ReactNode;
  /** Icon sau chữ (VD mũi tên đi tiếp) */
  iconRight?: React.ReactNode;
}

export function Button({
  title,
  variant = 'primary',
  isLoading = false,
  loadingTitle,
  style,
  textStyle,
  icon,
  iconRight,
  disabled,
  ...rest
}: ButtonProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const isDisabled = disabled || isLoading;
  const spinnerColor = {
    primary: colors.brand.onPrimary,
    dark: colors.brand.onInk,
    outline: colors.brand.link,
    ghost: colors.brand.link,
  }[variant];

  const getContainerStyle = () => {
    switch (variant) {
      case 'dark':
        return styles.darkContainer;
      case 'outline':
        return styles.outlineContainer;
      case 'ghost':
        return styles.ghostContainer;
      case 'primary':
      default:
        return styles.primaryContainer;
    }
  };

  const getTextStyle = () => {
    switch (variant) {
      case 'dark':
        return styles.darkText;
      case 'outline':
        return styles.outlineText;
      case 'ghost':
        return styles.ghostText;
      case 'primary':
      default:
        return styles.primaryText;
    }
  };

  return (
    <GuardedPressable
      accessibilityRole="button"
      busy={isLoading}
      style={({ pressed }) => [
        styles.baseContainer,
        getContainerStyle(),
        isDisabled && styles.disabledContainer,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
      disabled={disabled}
      {...rest}
    >
      {isLoading ? (
        <>
          <ActivityIndicator color={spinnerColor} size="small" />
          {loadingTitle ? <Text style={[styles.baseText, getTextStyle(), textStyle]}>{loadingTitle}</Text> : null}
        </>
      ) : (
        <>
          {icon}
          <Text style={[styles.baseText, getTextStyle(), textStyle]}>
            {title}
          </Text>
          {iconRight}
        </>
      )}
    </GuardedPressable>
  );
}

const useStyles = makeStyles((c) => ({
  baseContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
    paddingVertical: Spacing[4],
    paddingHorizontal: Spacing[6],
    minHeight: Spacing.buttonHeight,
    gap: Spacing.iconGap,
  },
  baseText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.size.md,
    lineHeight: Typography.lineHeight.md,
    flexShrink: 1,
    textAlign: 'center',
  },

  // Primary: cam, chữ mực
  primaryContainer: {
    backgroundColor: c.brand.primary,
  },
  primaryText: {
    color: c.brand.onPrimary,
  },

  // Dark: nền mực, chữ trắng
  darkContainer: {
    backgroundColor: c.brand.ink,
  },
  darkText: {
    color: c.brand.onInk,
  },

  // Outline: nền trắng, viền mảnh
  outlineContainer: {
    backgroundColor: c.brand.surface,
    borderWidth: 1.5,
    borderColor: c.brand.border,
  },
  outlineText: {
    color: c.brand.textOnDark,
  },

  // Ghost
  ghostContainer: {
    backgroundColor: 'transparent',
    minHeight: Spacing.minTouchTarget,
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[2],
  },
  ghostText: {
    color: c.brand.link,
    fontFamily: 'BeVietnamPro_600SemiBold',
  },

  // Disabled
  disabledContainer: {
    opacity: 0.7,
  },
  pressed: {
    opacity: 0.85,
  },
}));

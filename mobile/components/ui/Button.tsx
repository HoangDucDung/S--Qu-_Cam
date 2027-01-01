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
  variant?: 'primary' | 'outline' | 'ghost';
  /** Show loading spinner */
  isLoading?: boolean;
  /** Custom container style */
  style?: ViewStyle | ViewStyle[];
  /** Custom text style */
  textStyle?: TextStyle | TextStyle[];
  /** Optional icon to show before text */
  icon?: React.ReactNode;
}

export function Button({
  title,
  variant = 'primary',
  isLoading = false,
  style,
  textStyle,
  icon,
  disabled,
  ...rest
}: ButtonProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const isPrimary = variant === 'primary';
  const isOutline = variant === 'outline';
  const isGhost = variant === 'ghost';
  const isDisabled = disabled || isLoading;

  const getContainerStyle = () => {
    switch (variant) {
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
        <ActivityIndicator
          color={isPrimary ? colors.textOnGold : colors.gold500}
          size="small"
        />
      ) : (
        <>
          {icon}
          <Text style={[styles.baseText, getTextStyle(), textStyle]}>
            {title}
          </Text>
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
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.md,
    lineHeight: Typography.lineHeight.md,
  },
  
  // Primary
  // Phẳng, vàng đặc — không phát sáng (thiết kế "đen than + vàng nhấn")
  primaryContainer: {
    backgroundColor: c.brand.primary,
  },
  primaryText: {
    color: c.brand.onPrimary,
  },

  // Outline: mặt tối đặc + viền mảnh
  outlineContainer: {
    backgroundColor: c.brand.surface,
    borderWidth: 1,
    borderColor: c.brand.border,
  },
  outlineText: {
    color: c.textPrimary,
    fontFamily: 'Inter_500Medium',
  },

  // Ghost
  ghostContainer: {
    backgroundColor: 'transparent',
    minHeight: undefined,
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[2],
  },
  ghostText: {
    color: c.gold500,
    fontFamily: 'Inter_600SemiBold',
  },

  // Disabled
  disabledContainer: {
    opacity: 0.7,
  },
  pressed: {
    opacity: 0.85,
  },
}));

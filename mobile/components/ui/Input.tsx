import React, { useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Pressable,
  Text,
  TextInputProps,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography, Spacing, Radius } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { t } from '@/lib/i18n';

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle | ViewStyle[];
  /** Override style cho khung input (border, radius, background) */
  inputContainerStyle?: ViewStyle | ViewStyle[];
  /** testID cho View bao quanh input (inputContainerStyle) */
  inputContainerTestID?: string;
  isPassword?: boolean;
  icon?: React.ReactNode;
  /** Màu icon mắt ẩn / hiện mật khẩu (mặc định: chữ mờ của giao diện) */
  eyeIconColor?: string;
}

export function Input({
  label,
  error,
  containerStyle,
  inputContainerStyle,
  inputContainerTestID,
  isPassword,
  style,
  icon,
  eyeIconColor,
  ...rest
}: InputProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { placeholderTextColor: placeholderColorProp, onFocus: onFocusProp, onBlur: onBlurProp, ...remaining } = rest;
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}

      <View
        testID={inputContainerTestID}
        style={[
          styles.inputContainer,
          isFocused && styles.inputContainerFocused,
          !!error && styles.inputContainerError,
          inputContainerStyle,
        ]}
      >
        {icon}
        <TextInput
          style={[styles.input, style]}
          placeholderTextColor={placeholderColorProp ?? colors.brand.textOnDarkMuted}
          secureTextEntry={isPassword && !showPassword}
          onFocus={(e) => {
            setIsFocused(true);
            onFocusProp?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlurProp?.(e);
          }}
          {...remaining}
        />
        
        {isPassword && (
          <Pressable
            style={styles.eyeButton}
            onPress={() => setShowPassword(!showPassword)}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? t('Ẩn mật khẩu') : t('Hiện mật khẩu')}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={eyeIconColor ?? colors.brand.textOnDarkMuted}
            />
          </Pressable>
        )}
      </View>

      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  container: {
    marginBottom: Spacing[4],
  },
  // Màu theo giao diện (brand.*) — cùng ngôn ngữ ô nhập PillTextField
  label: {
    fontFamily: 'Inter_500Medium',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm,
    color: c.brand.textOnDarkMuted,
    marginBottom: Spacing[2],
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.brand.surface,
    borderRadius: Radius.field,
    borderWidth: 1,
    borderColor: c.brand.border,
    paddingHorizontal: Spacing[4],
    gap: Spacing.iconGap,
  },
  inputContainerFocused: {
    borderColor: c.brand.primary,
  },
  inputContainerError: {
    borderColor: c.error,
  },
  // KHÔNG đặt lineHeight cho TextInput: iOS cắt mất chân chữ (y, j, g) khi ô cao cố định.
  // Cao theo khung (inputContainer), chữ căn giữa dọc.
  input: {
    flex: 1,
    alignSelf: 'stretch',
    paddingVertical: 0,
    fontFamily: 'Inter_400Regular',
    fontSize: Typography.size.base,
    color: c.brand.textOnDark,
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  eyeButton: {
    paddingVertical: Spacing[2],
  },
  errorText: {
    fontFamily: 'Inter_400Regular',
    fontSize: Typography.size.xs,
    color: c.error,
    marginTop: Spacing[1],
  },
}));

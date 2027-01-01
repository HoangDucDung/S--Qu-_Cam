import React, { useState } from 'react';
import {
  View,
  TextInput,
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
  /** Chú thích dưới ô (ẩn khi đang có `error`) */
  hint?: string;
  /** Hiện `số ký tự / maxLength` bên phải nhãn (cần `label`, `value`, `maxLength`) */
  showCounter?: boolean;
  containerStyle?: ViewStyle | ViewStyle[];
  /** Override style cho khung input (border, radius, background) */
  inputContainerStyle?: ViewStyle | ViewStyle[];
  /** testID cho View bao quanh input (inputContainerStyle) */
  inputContainerTestID?: string;
  icon?: React.ReactNode;
}

export function Input({
  label,
  error,
  hint,
  showCounter = false,
  containerStyle,
  inputContainerStyle,
  inputContainerTestID,
  style,
  icon,
  ...rest
}: InputProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { placeholderTextColor: placeholderColorProp, onFocus: onFocusProp, onBlur: onBlurProp, ...remaining } = rest;
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <View style={styles.labelRow}>
          <Text style={styles.label}>{label}</Text>
          {showCounter && rest.maxLength ? (
            <Text
              style={styles.counter}
              accessibilityLabel={t('Đã nhập {count} trên {max} ký tự', { count: rest.value?.length ?? 0, max: rest.maxLength })}
            >
              {`${rest.value?.length ?? 0}/${rest.maxLength}`}
            </Text>
          ) : null}
        </View>
      ) : null}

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
      </View>

      {error ? (
        <View style={styles.errorRow} accessible accessibilityRole="alert" accessibilityLabel={error}>
          <Ionicons name="warning-outline" size={18} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  container: {
    marginBottom: Spacing[4],
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing[3],
    marginBottom: Spacing[2],
  },
  label: {
    flexShrink: 1,
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
    color: c.brand.textOnDark,
  },
  counter: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm,
    color: c.brand.textOnDarkMuted,
  },
  hint: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm,
    color: c.brand.textOnDarkMuted,
    marginTop: Spacing[2],
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: Spacing.inputHeight,
    backgroundColor: c.brand.surface,
    borderRadius: Radius.field,
    borderWidth: 1.5,
    borderColor: c.brand.border,
    paddingHorizontal: Spacing[4],
    gap: Spacing.iconGap,
  },
  inputContainerFocused: {
    borderColor: c.brand.secondary,
  },
  inputContainerError: {
    borderColor: c.error,
    backgroundColor: c.errorBg,
  },
  // KHÔNG đặt lineHeight cho TextInput: iOS cắt mất chân chữ (y, j, g) khi ô cao cố định.
  // Cao theo khung (inputContainer), chữ căn giữa dọc.
  input: {
    flex: 1,
    alignSelf: 'stretch',
    paddingVertical: 0,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.md,
    color: c.brand.textOnDark,
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing[2],
  },
  errorText: {
    flex: 1,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm,
    color: c.error,
  },
}));

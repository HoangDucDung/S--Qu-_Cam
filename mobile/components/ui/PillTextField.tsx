import React from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  type KeyboardTypeOptions,
  type TextInputProps,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

export interface PillTextFieldIcon {
  name: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  /** Có `onPress` → icon thành nút bấm (vùng chạm 44×44); không có → chỉ trang trí */
  onPress?: () => void;
  accessibilityLabel?: string;
}

export interface PillTextFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  error?: string;
  trailingIcon?: PillTextFieldIcon;
  multiline?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: TextInputProps['autoCapitalize'];
  maxLength?: number;
  editable?: boolean;
  /** Mặc định dùng placeholder làm nhãn trợ năng */
  accessibilityLabel?: string;
  /** Ô mật khẩu: ẩn ký tự */
  secureTextEntry?: boolean;
  autoComplete?: TextInputProps['autoComplete'];
  textContentType?: TextInputProps['textContentType'];
  /** Popup sửa một trường: mở là đặt con trỏ sẵn + Enter để lưu */
  autoFocus?: boolean;
  returnKeyType?: TextInputProps['returnKeyType'];
  onSubmitEditing?: () => void;
  testID?: string;
}

/** Bù để icon (22pt) đạt vùng chạm tối thiểu 44×44 */
const ICON_HIT_SLOP = (Spacing.minTouchTarget - Spacing.fieldIconSize) / 2;

/**
 * Ô nhập dạng viên thuốc trên nền tối: nền xám đậm, bo 20,
 * có icon tuỳ chọn ở cuối ô. `multiline` → ô ghi chú cao 100.
 */
export function PillTextField({
  value,
  onChangeText,
  placeholder,
  error,
  trailingIcon,
  multiline = false,
  keyboardType,
  autoCapitalize,
  maxLength,
  editable = true,
  accessibilityLabel,
  secureTextEntry,
  autoComplete,
  textContentType,
  autoFocus,
  returnKeyType,
  onSubmitEditing,
  testID,
}: PillTextFieldProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.container}>
      <View
        style={[
          styles.field,
          multiline ? styles.fieldMultiline : null,
          error ? styles.fieldError : null,
        ]}
      >
        <TextInput
          style={[styles.input, multiline ? styles.inputMultiline : null]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.brand.textOnDarkMuted}
          multiline={multiline}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          maxLength={maxLength}
          editable={editable}
          accessibilityLabel={accessibilityLabel ?? placeholder}
          secureTextEntry={secureTextEntry}
          autoComplete={autoComplete}
          textContentType={textContentType}
          autoCorrect={secureTextEntry ? false : undefined}
          autoFocus={autoFocus}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          testID={testID}
        />
        {trailingIcon ? (
          trailingIcon.onPress ? (
            <Pressable
              onPress={trailingIcon.onPress}
              disabled={!editable}
              hitSlop={ICON_HIT_SLOP}
              accessibilityRole="button"
              accessibilityLabel={trailingIcon.accessibilityLabel}
              style={({ pressed }) => [styles.icon, pressed && styles.pressed]}
            >
              <Ionicons name={trailingIcon.name} size={Spacing.fieldIconSize} color={trailingIcon.color} />
            </Pressable>
          ) : (
            <View style={styles.icon}>
              <Ionicons name={trailingIcon.name} size={Spacing.fieldIconSize} color={trailingIcon.color} />
            </View>
          )
        ) : null}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  container: {
    gap: Spacing[1],
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: Spacing.pillFieldHeight,
    borderRadius: Radius.field,
    backgroundColor: c.brand.surface,
    borderWidth: 1,
    borderColor: c.brand.border,
    paddingHorizontal: Spacing[4],
  },
  fieldMultiline: {
    height: Spacing.noteFieldHeight,
    alignItems: 'flex-start',
    paddingVertical: Spacing[3],
  },
  fieldError: {
    borderWidth: 1,
    borderColor: c.error,
  },
  input: {
    flex: 1,
    paddingVertical: Spacing[2],
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.base,
  },
  inputMultiline: {
    height: '100%',
    paddingVertical: 0,
    fontFamily: 'BeVietnamPro_400Regular',
    textAlignVertical: 'top',
  },
  icon: {
    marginLeft: Spacing[2],
  },
  pressed: {
    opacity: 0.7,
  },
  errorText: {
    paddingHorizontal: Spacing[4],
    color: c.error,
    fontFamily: 'BeVietnamPro_500Medium',
    fontSize: Typography.size.xs,
    lineHeight: Typography.lineHeight.xs,
  },
}));

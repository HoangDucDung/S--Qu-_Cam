import React, { useRef } from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { Typography, Spacing, Radius, FontFamily } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { STICKER_BORDER } from '@/theme/controls';
import { t } from '@/lib/i18n';

export const OTP_CODE_LENGTH = 6;

interface OtpCodeInputProps {
  /** Mã đang nhập (chỉ chữ số, tối đa `length` ký tự) */
  value: string;
  onChange: (value: string) => void;
  length?: number;
  editable?: boolean;
  testID?: string;
}

/**
 * Ô nhập mã số kiểu OTP: mỗi chữ số một ô viền mực (B+), gõ xong tự nhảy ô kế, xoá lùi ở ô trống về ô trước,
 * dán / tự điền cả mã vào một ô thì rải ra các ô.
 */
export function OtpCodeInput({ value, onChange, length = OTP_CODE_LENGTH, editable = true, testID }: OtpCodeInputProps) {
  const styles = useStyles();
  const inputRefs = useRef<(React.ComponentRef<typeof TextInput> | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? '');

  const handleChangeText = (text: string, index: number) => {
    const typed = text.replace(/[^0-9]/g, '');
    if (typed.length > 1) {
      // Dán / tự điền cả mã → điền từ ô hiện tại trở đi
      const next = (value.slice(0, index) + typed).slice(0, length);
      onChange(next);
      inputRefs.current[Math.min(next.length, length - 1)]?.focus();
      return;
    }
    const next = [...digits];
    next[index] = typed;
    onChange(next.join('').slice(0, length));
    if (typed && index < length - 1) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      onChange(next.join(''));
      inputRefs.current[index - 1]?.focus();
    }
  };

  return (
    <View style={styles.row} testID={testID}>
      {digits.map((digit, index) => (
        <Pressable key={index} onPress={() => inputRefs.current[index]?.focus()}>
          <TextInput
            ref={(ref) => { inputRefs.current[index] = ref; }}
            style={[styles.box, digit ? styles.boxFilled : null]}
            value={digit}
            onChangeText={(text) => handleChangeText(text, index)}
            onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
            keyboardType="number-pad"
            textContentType={index === 0 ? 'oneTimeCode' : 'none'}
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            selectTextOnFocus
            editable={editable}
            caretHidden
            accessibilityLabel={t('Chữ số {v0} của mã OTP', { v0: index + 1 })}
          />
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: 'row',
    gap: Spacing[3],
    justifyContent: 'center',
  },
  box: {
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
  boxFilled: {
    backgroundColor: c.brand.accentSoft,
  },
}));

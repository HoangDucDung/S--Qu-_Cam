import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  error?: string;
  disabled?: boolean;
  testID?: string;
}

/** Ô đánh dấu kèm câu; chạm vào câu cũng đổi trạng thái */
export function Checkbox({ checked, onChange, label, error, disabled = false, testID }: CheckboxProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View>
      <Pressable
        onPress={() => onChange(!checked)}
        disabled={disabled}
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled }}
        accessibilityLabel={label}
        style={styles.row}
        testID={testID}
      >
        <View style={[styles.box, checked && styles.boxChecked, !!error && !checked && styles.boxError]}>
          {checked ? <Ionicons name="checkmark" size={16} color={colors.brand.primary} /> : null}
        </View>
        <Text style={styles.label}>{label}</Text>
      </Pressable>
      {error ? (
        <View style={styles.errorRow} accessible accessibilityRole="alert" accessibilityLabel={error}>
          <Ionicons name="warning-outline" size={18} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing[3],
    minHeight: Spacing[12],
    paddingVertical: Spacing[3],
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: c.brand.border,
    backgroundColor: c.brand.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: {
    backgroundColor: c.brand.ink,
    borderColor: c.brand.ink,
  },
  boxError: {
    backgroundColor: c.errorBg,
    borderColor: c.error,
  },
  label: {
    flex: 1,
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  errorText: {
    flex: 1,
    color: c.error,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm,
  },
}));

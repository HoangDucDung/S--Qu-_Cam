import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { GuardedPressable } from '@/components/ui/GuardedPressable';
import { Radius } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

interface RoundIconButtonProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  /** Cho trình đọc màn hình — nút không có chữ */
  label: string;
  onPress: () => unknown;
  testID?: string;
}

/** Nút tròn trắng 46 chỉ có icon, đặt trên nền màu (đầu màn, thẻ quỹ) */
export function RoundIconButton({ icon, label, onPress, testID }: RoundIconButtonProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <GuardedPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={22} color={colors.brand.textOnDark} />
    </GuardedPressable>
  );
}

const useStyles = makeStyles((c) => ({
  button: {
    width: 46,
    height: 46,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.brand.surface,
  },
  pressed: {
    opacity: 0.7,
  },
}));

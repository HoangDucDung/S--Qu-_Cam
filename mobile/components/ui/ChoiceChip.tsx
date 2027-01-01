import React from 'react';
import { Pressable, Text, type StyleProp, type ViewStyle } from 'react-native';
import { Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { glassPill, selectedPill } from '@/theme/controls';

interface ChoiceChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Chip chọn một trong nhóm (radio) dùng chung cho các bảng bộ lọc:
 * chưa chọn = kính (`glassPill`), đang chọn = nền vàng nhạt + viền vàng (`selectedPill`).
 */
export function ChoiceChip({ label, selected, onPress, style, testID }: ChoiceChipProps) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, style, pressed && styles.pressed]}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      testID={testID}
      hitSlop={CHIP_HIT_SLOP}
    >
      <Text style={[styles.text, selected && styles.textSelected]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Chip cao 32 → vùng chạm bù lên 44 */
const CHIP_HIT_SLOP = { top: 6, bottom: 6 };

const useStyles = makeStyles((c) => ({
  chip: {
    ...glassPill(c),
    minHeight: Spacing[8],
    paddingHorizontal: Spacing[3],
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: selectedPill(c),
  text: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.sm,
  },
  textSelected: {
    color: c.brand.link,
    fontFamily: 'BeVietnamPro_700Bold',
  },
  pressed: {
    opacity: 0.8,
  },
}));

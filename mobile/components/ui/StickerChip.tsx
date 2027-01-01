import React from 'react';
import { Pressable, Text, type StyleProp, type ViewStyle } from 'react-native';
import { Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { glassPill, STICKER_BORDER } from '@/theme/controls';

interface StickerChipProps {
  label: string;
  /** Đang bật → đặc màu mực, chữ kem (artifact `.chip-on`) */
  active?: boolean;
  /** Viền nét đứt — chip hành động ("+ Lọc", "+ Thêm bạn") */
  dashed?: boolean;
  onPress: () => void;
  /** Mặc định 34 (hàng lọc nhanh); chip tab 38 */
  height?: 34 | 38;
  accessibilityLabel?: string;
  /** `button` (mặc định) hoặc `tab` cho hàng chip làm tab */
  role?: 'button' | 'tab';
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Chip B+ "Sticker Pop" (artifact `.chip`): viên thuốc kem viền mực 2, chữ đậm 13;
 * bật = nền mực / chữ kem; `dashed` = viền nét đứt cho chip mở thêm. Vùng chạm bù lên 44.
 */
export function StickerChip({
  label,
  active = false,
  dashed = false,
  onPress,
  height = 34,
  accessibilityLabel,
  role = 'button',
  style,
  testID,
}: StickerChipProps) {
  const styles = useStyles();
  const slop = (Spacing.minTouchTarget - height) / 2;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={{ top: slop, bottom: slop }}
      style={({ pressed }) => [
        styles.chip,
        { height },
        active && styles.active,
        dashed && styles.dashed,
        style,
        pressed && styles.pressed,
      ]}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: active }}
      testID={testID}
    >
      <Text style={[styles.text, active && styles.textActive]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  chip: {
    ...glassPill(c),
    borderWidth: STICKER_BORDER,
    paddingHorizontal: Spacing[4] - 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: {
    backgroundColor: c.brand.chipActive,
    borderColor: c.brand.line,
  },
  dashed: {
    borderStyle: 'dashed',
  },
  text: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.size.sm,
  },
  textActive: {
    color: c.brand.onChipActive,
  },
  pressed: {
    opacity: 0.8,
  },
}));

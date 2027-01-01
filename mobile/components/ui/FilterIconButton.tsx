import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { stickerSquare } from '@/theme/controls';
import { t } from '@/lib/i18n';

interface FilterIconButtonProps {
  /** Số bộ lọc đang bật — > 0 thì hiện huy hiệu số */
  count: number;
  onPress: () => void;
  testID?: string;
}

/** Nới vùng chạm nút tròn lên 44×44 */
const HIT_SLOP = (Spacing.minTouchTarget - Spacing.profileBackButtonSize) / 2;

/**
 * Nút bộ lọc ☰ (3 gạch ngang song song) dùng chung — "Hôm nay ăn gì?" và màn tìm kiếm.
 * Nút tròn kính + huy hiệu vàng đếm số bộ lọc đang bật.
 */
export function FilterIconButton({ count, onPress, testID }: FilterIconButtonProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={HIT_SLOP}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? t('Bộ lọc, đang bật {count}', { count }) : t('Bộ lọc')}
      testID={testID}
    >
      <Ionicons name="filter" size={Spacing.profileIconSize} color={colors.brand.textOnDark} />
      {count > 0 ? (
        <View style={styles.badge} testID={testID ? `${testID}-badge` : undefined}>
          <Text style={styles.badgeText}>{count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  button: {
    ...stickerSquare(c, Spacing.minTouchTarget),
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -Spacing[1],
    right: -Spacing[1],
    minWidth: Spacing[5],
    height: Spacing[5],
    paddingHorizontal: Spacing[1],
    borderRadius: Radius.full,
    backgroundColor: c.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: c.brand.onPrimary,
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.size.xs,
  },
  pressed: {
    opacity: 0.7,
  },
}));

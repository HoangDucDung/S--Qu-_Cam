import React from 'react';
import { Text, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, Typography, Radius } from '@/design/tokens';
import { STICKER_BORDER, stickerShadow } from '@/theme/controls';
import { UnreadBadge } from '@/components/ui/UnreadBadge';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

interface SettingsRowProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  testID?: string;
  /** Số mục mới (VD lời mời kết bạn đang chờ); 0 / thiếu → không hiện */
  badgeCount?: number;
  /** Giá trị hiện tại hiển thị bên phải (VD "Tiếng Việt") */
  value?: string;
  /** Viên vàng nhỏ bên phải (VD "3/10" số bạn) */
  pill?: string;
  /** Nằm trong `SettingsGroup` → dòng phẳng cao 52 (không viền / nền riêng) + mũi tên › */
  grouped?: boolean;
}

/** Bù dọc để dòng cao 40 đạt vùng chạm tối thiểu 44 */
const ROW_VERTICAL_SLOP = (Spacing.minTouchTarget - Spacing.profileSettingsRowHeight) / 2;
const ROW_HIT_SLOP = { top: ROW_VERTICAL_SLOP, bottom: ROW_VERTICAL_SLOP };

/** Dòng cài đặt: icon vàng + nhãn, cả dòng bấm được (`profile.svg` — nhóm "Cài đặt") */
export function SettingsRow({ icon, label, onPress, testID, badgeCount = 0, value, pill, grouped = false }: SettingsRowProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      hitSlop={grouped ? undefined : ROW_HIT_SLOP}
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}: ${value}` : label}
      style={({ pressed }) => [grouped ? styles.groupedRow : styles.row, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={Spacing.profileIconSize} color={colors.brand.primary} />
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
      {value ? (
        <Text style={styles.value} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {pill ? (
        <View style={styles.pill}>
          <Text style={styles.pillText}>{pill}</Text>
        </View>
      ) : null}
      <UnreadBadge count={badgeCount} />
      {grouped ? <Ionicons name="chevron-forward" size={18} color={colors.brand.textOnDarkMuted} /> : null}
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    minHeight: Spacing.profileSettingsRowHeight,
    paddingHorizontal: Spacing[4],
    // B+: mỗi dòng là một thẻ sticker (mặt kem, viền mực, bóng cứng nhỏ)
    backgroundColor: c.brand.surface,
    borderRadius: Radius.lg,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    ...stickerShadow(c, 2),
  },
  // Trong SettingsGroup: dòng phẳng (artifact .row: cao 52, lề 14, khoảng 12)
  groupedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    minHeight: 52,
    paddingHorizontal: Spacing[3] + 2,
  },
  pill: {
    backgroundColor: c.brand.accentSoft,
    borderWidth: 1.5,
    borderColor: c.brand.ink,
    borderRadius: Radius.full,
    paddingHorizontal: 9,
    paddingVertical: 1,
  },
  pillText: {
    color: c.brand.textOnDark,
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
  },
  pressed: {
    opacity: 0.8,
  },
  value: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.sm,
  },
  label: {
    flex: 1,
    color: c.brand.textOnDark,
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.profileBody,
    lineHeight: Typography.lineHeight.profileBody,
  },
}));

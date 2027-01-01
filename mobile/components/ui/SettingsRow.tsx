import React from 'react';
import { ActivityIndicator, Text, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, Typography, Radius } from '@/design/tokens';
import { STICKER_BORDER } from '@/theme/controls';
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
  /** Nằm trong `SettingsGroup` → dòng phẳng cao 68 (không viền / nền riêng) + mũi tên › */
  grouped?: boolean;
  /** Câu phụ dưới nhãn (VD "Chỉ trên máy này") */
  description?: string;
  /** Thao tác không khôi phục được → chữ và icon đỏ */
  danger?: boolean;
  /** Đang chạy → vòng xoay thay mũi tên, khoá dòng */
  busy?: boolean;
  disabled?: boolean;
}

/** Bù dọc để dòng cao 40 đạt vùng chạm tối thiểu 44 */
const ROW_VERTICAL_SLOP = (Spacing.minTouchTarget - Spacing.profileSettingsRowHeight) / 2;
const ROW_HIT_SLOP = { top: ROW_VERTICAL_SLOP, bottom: ROW_VERTICAL_SLOP };

/** Dòng cài đặt: icon vàng + nhãn, cả dòng bấm được (`profile.svg` — nhóm "Cài đặt") */
export function SettingsRow({ icon, label, onPress, testID, badgeCount = 0, value, pill, grouped = false, description, danger = false, busy = false, disabled = false }: SettingsRowProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      hitSlop={grouped ? undefined : ROW_HIT_SLOP}
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}: ${value}` : label}
      accessibilityHint={description}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      style={({ pressed }) => [grouped ? styles.groupedRow : styles.row, pressed && styles.pressed]}
    >
      <View style={grouped ? [styles.iconBox, danger && styles.iconBoxDanger] : undefined}>
        <Ionicons
          name={icon}
          size={grouped ? 22 : Spacing.profileIconSize}
          color={danger ? colors.error : grouped ? colors.brand.textOnDark : colors.brand.link}
        />
      </View>
      <View style={styles.texts}>
        <Text style={[styles.label, danger && styles.labelDanger]} numberOfLines={2}>
          {label}
        </Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>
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
      {busy ? (
        <ActivityIndicator color={danger ? colors.error : colors.brand.link} />
      ) : grouped ? (
        <Ionicons name="chevron-forward" size={20} color={danger ? colors.error : colors.brand.textOnDark} />
      ) : null}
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
    // Mỗi dòng là một thẻ trắng viền mảnh
    backgroundColor: c.brand.surface,
    borderRadius: Radius.lg,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.line,
  },
  // Trong SettingsGroup: dòng phẳng, icon trong ô cam nhạt
  groupedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 68,
    paddingVertical: 10,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.brand.accentSoft,
  },
  iconBoxDanger: {
    backgroundColor: c.errorBg,
  },
  texts: {
    flex: 1,
  },
  description: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm,
  },
  pill: {
    backgroundColor: c.brand.accentSoft,
    borderWidth: 1.5,
    borderColor: c.brand.line,
    borderRadius: Radius.full,
    paddingHorizontal: 9,
    paddingVertical: 1,
  },
  pillText: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: 11,
  },
  pressed: {
    opacity: 0.8,
  },
  value: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.sm,
  },
  labelDanger: {
    color: c.error,
  },
  label: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.profileBody,
    lineHeight: Typography.lineHeight.profileBody,
  },
}));

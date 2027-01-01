import React from 'react';
import { View, Text, StyleSheet, Pressable, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, Typography, Radius } from '@/design/tokens';
import { STICKER_BORDER, stickerShadow } from '@/theme/controls';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { t } from '@/lib/i18n';

interface ProfileInfoCardProps {
  /** Nhãn chữ thường ("Họ", "Địa chỉ của bạn", ...) */
  label: string;
  /** Giá trị in đậm — `null` → "Chưa cập nhật" chữ mờ (FR-009) */
  value: string | null;
  /** Icon vàng đứng trước nhãn */
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  /** Số dòng tối đa của giá trị, dư thì "…" (FR-010) — mặc định 1 */
  valueLines?: 1 | 2;
  /** Giá trị thẳng hàng với chữ của nhãn (lùi sau icon) — thẻ Giới tính / Ngày sinh */
  alignValueWithLabel?: boolean;
  /** Có → thẻ bấm được (Họ / Tên); không → chỉ hiển thị */
  onPress?: () => void;
  /** Bắt buộc khi có `onPress`, VD "Sửa tên" */
  accessibilityLabel?: string;
  /** Trường không sửa được (VD Email đăng nhập): nền mờ, chữ mờ, ổ khoá bên phải, trợ năng báo "bị khoá" */
  locked?: boolean;
  /** Chiều cao / flex do màn quyết định */
  style?: StyleProp<ViewStyle>;
}

/** Thẻ nhãn + giá trị của màn Hồ sơ (`assets/tham-khao/profile.svg`) */
export function ProfileInfoCard({
  label,
  value,
  icon,
  valueLines = 1,
  alignValueWithLabel = false,
  onPress,
  accessibilityLabel,
  locked = false,
  style,
}: ProfileInfoCardProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const content = (
    <>
      <View style={styles.labelRow}>
        {icon ? (
          <Ionicons name={icon} size={Spacing.profileIconSize} color={colors.brand.primary} />
        ) : null}
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text
        style={[
          styles.value,
          value === null && styles.valueEmpty,
          locked && styles.valueLocked,
          icon && alignValueWithLabel && styles.valueIndented,
        ]}
        numberOfLines={valueLines}
        ellipsizeMode="tail"
      >
        {value ?? t('Chưa cập nhật')}
      </Text>
    </>
  );

  if (locked) {
    return (
      <View
        style={[styles.card, styles.cardLocked, style]}
        accessible
        accessibilityLabel={`${label}: ${value ?? t('Chưa cập nhật')}`}
        accessibilityHint={t('Email đăng nhập — không đổi được')}
        accessibilityState={{ disabled: true }}
      >
        <View style={styles.lockedBody}>{content}</View>
        <Ionicons name="lock-closed-outline" size={Spacing.profileIconSize} color={colors.brand.textOnDarkMuted} />
      </View>
    );
  }

  if (!onPress) {
    return <View style={[styles.card, style]}>{content}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.card, style, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  card: {
    // B+: thẻ sticker
    backgroundColor: c.brand.surface,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    justifyContent: 'center',
    gap: Spacing[2],
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    ...stickerShadow(c, 2),
  },
  pressed: {
    opacity: 0.8,
  },
  // Bị khoá: nền kem đậm, không bóng cứng (không phải thứ để bấm), ổ khoá nằm phải
  cardLocked: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.brand.surfaceMuted,
    shadowOpacity: 0,
    elevation: 0,
  },
  lockedBody: {
    flex: 1,
    gap: Spacing[2],
  },
  valueLocked: {
    color: c.brand.textOnDarkMuted,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  label: {
    flexShrink: 1,
    color: c.brand.textOnDark,
    fontFamily: 'Inter_400Regular',
    fontSize: Typography.size.profileBody,
    lineHeight: Typography.lineHeight.profileBody,
  },
  value: {
    color: c.brand.textOnDark,
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.profileBody,
    lineHeight: Typography.lineHeight.profileBody,
  },
  valueEmpty: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'Inter_400Regular',
  },
  valueIndented: {
    // Bằng bề rộng icon + khoảng cách icon–nhãn
    paddingLeft: Spacing.profileIconSize + Spacing[2],
  },
}));

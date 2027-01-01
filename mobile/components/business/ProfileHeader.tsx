import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, Typography, FontFamily, displayLineHeight } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { stickerSquare } from '@/theme/controls';
import { t } from '@/lib/i18n';

interface ProfileHeaderProps {
  title: string;
  /** Bỏ trống → không có nút quay lại (màn là một tab) */
  onBack?: () => void;
  /** Nút phụ bên phải (VD nút tròn "Thêm bạn"), đối xứng với nút quay lại */
  right?: React.ReactNode;
}

/** Nút tròn 44 (đủ vùng chạm, không cần hitSlop) */
const BACK_SIZE = Spacing.minTouchTarget;

/**
 * Thanh tiêu đề màn: nút tròn quay lại · tiêu đề 20 CĂN TRÁI
 * ngay cạnh nút · phần phụ bên phải (VD viên "3/10 bạn", nút bộ lọc).
 */
export function ProfileHeader({ title, onBack, right }: ProfileHeaderProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.row}>
      {onBack ? (
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel={t('Quay lại')}
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
      >
        <Ionicons name="chevron-back" size={Spacing.profileIconSize} color={colors.brand.textOnDark} />
      </Pressable>
      ) : null}
      <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
      {right ? <View>{right}</View> : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    minHeight: BACK_SIZE,
  },
  title: {
    flex: 1,
    color: c.brand.textOnDark,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.xl,
    lineHeight: displayLineHeight(Typography.size.xl),
  },
  backButton: {
    ...stickerSquare(c, BACK_SIZE),
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
}));

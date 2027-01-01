import React from 'react';
import { ScrollView, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FontFamily, Spacing, Typography, displayLineHeight } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { STICKER_BORDER, surfaceCard } from '@/theme/controls';
import { PopupActions, type PopupAction } from '@/components/ui/PopupActions';

export interface PopupViewProps {
  title?: string;
  /** Câu mô tả dưới tiêu đề (chữ mờ) */
  message?: string;
  /** Icon trong vòng vàng gà con trên đầu (VD `checkmark` khi báo thành công) — có icon thì nội dung căn giữa */
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  /** Căn tiêu đề / mô tả. Mặc định: có `icon` → giữa, không → trái */
  align?: 'start' | 'center';
  /** Nội dung riêng (form, bộ chọn…) nằm giữa mô tả và hàng nút */
  children?: React.ReactNode;
  /** Bọc nội dung trong ScrollView (form dài trên máy thấp / khi bàn phím mở) */
  scrollable?: boolean;
  /** Giãn phần nội dung khi popup có chiều cao cố định và tự quản lý cuộn. */
  fillBody?: boolean;
  /** Hàng nút cuối popup — xem `PopupActions` */
  actions?: PopupAction[];
  compactActions?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Thẻ popup B+ (KHÔNG gồm Modal / lớp phủ — xem `Popup`): mặt kem viền mực + bóng cứng, [icon] → tiêu đề Baloo →
 * mô tả → nội dung → hàng nút. Tách riêng để dùng lại khung khi cần tự dựng lớp ngoài.
 */
export function PopupView({
  title,
  message,
  icon,
  align = icon ? 'center' : 'start',
  children,
  scrollable = false,
  fillBody = false,
  actions,
  compactActions,
  style,
  testID,
}: PopupViewProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const centered = align === 'center';

  return (
    <View style={[styles.card, style]} testID={testID}>
      {icon ? (
        <View style={styles.iconBadge}>
          <Ionicons name={icon} size={34} color={colors.brand.onAccent} />
        </View>
      ) : null}
      {title ? (
        <Text style={[styles.title, centered && styles.center]} accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      {message ? <Text style={[styles.message, centered && styles.center]}>{message}</Text> : null}
      {children ? (
        scrollable ? (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.body, fillBody && styles.fillBody]}>{children}</View>
        )
      ) : null}
      {actions && actions.length > 0 ? (
        <View style={styles.actions}>
          <PopupActions actions={actions} compact={compactActions} />
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  card: {
    ...surfaceCard(c),
    backgroundColor: c.brand.surface,
    padding: Spacing[5],
    gap: Spacing[3],
    maxHeight: '90%',
  },
  iconBadge: {
    alignSelf: 'center',
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: c.brand.accent,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: c.brand.textOnDark,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.profileSection,
    lineHeight: displayLineHeight(Typography.size.profileSection),
  },
  message: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'Inter_500Medium',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm,
  },
  center: {
    textAlign: 'center',
  },
  scroll: {
    flexGrow: 0,
  },
  fillBody: { flex: 1 },
  body: {
    gap: Spacing[4],
  },
  actions: {
    marginTop: Spacing[2],
  },
}));

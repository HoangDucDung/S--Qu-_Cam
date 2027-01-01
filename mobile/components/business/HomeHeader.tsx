import React from 'react';
import { View, Text, Image, Pressable } from 'react-native';
import { Spacing, Typography, Radius, FontFamily, displayLineHeight } from '@/design/tokens';
import { topSpacing } from '@/hooks/useTopInset';
import { makeStyles } from '@/theme/makeStyles';
import { STICKER_BORDER, stickerShadow } from '@/theme/controls';
import { t } from '@/lib/i18n';
import { resolveMediaUrl } from '@/lib/format/mediaUrl';

interface HomeHeaderProps {
  name: string;
  avatarUrl?: string | null;
  /** Có thì ô avatar VÀ khối lời chào bấm được — mở màn Hồ sơ */
  onAvatarPress?: () => void;
  /**
   * Chiều cao vùng thanh trạng thái / tai thỏ (`insets.top`). Panel tràn lên dưới vùng này
   * (không hở dải nền phía trên), nội dung vẫn nằm dưới nó.
   */
  topInset?: number;
}

/** Ô vuông sticker của avatar */
const ICON_BOX = 44;

/**
 * Lề trên panel: số đo Figma (74) tính từ mép trên khung máy — đã gồm thanh trạng thái.
 * Máy có tai thỏ/Dynamic Island cao hơn → nội dung phải nằm dưới insets.top + khoảng thở.
 */
export function headerPaddingTop(topInset: number): number {
  return topSpacing(Spacing.homeHeaderPaddingTop, topInset, Spacing[4]);
}

/**
 * Header màn Trang chủ — B+ "Sticker Pop": hàng trên là tên app + avatar (ô vuông sticker viền mực, bóng cứng);
 * dưới là lời chào. Nhận data qua props, KHÔNG tự gọi useProfile/useAuthStore.
 */
export function HomeHeader({
  name,
  avatarUrl,
  onAvatarPress,
  topInset = 0,
}: HomeHeaderProps) {
  const styles = useStyles();
  const paddingTop = headerPaddingTop(topInset);
  const initial = name.charAt(0).toUpperCase() || '?';

  const avatarUri = resolveMediaUrl(avatarUrl);
  const avatar = avatarUri ? (
    <Image source={{ uri: avatarUri }} style={styles.avatar} />
  ) : (
    <View style={styles.avatarFallback}>
      <Text style={styles.avatarInitial}>{initial}</Text>
    </View>
  );

  const greeting = (
    <>
      <Text style={styles.hello} numberOfLines={1}>
        {t('Chào')} <Text style={styles.hello}>{name}</Text>,
      </Text>
      <Text style={styles.headline} numberOfLines={1}>
        {t('Hôm nay thu chi thế nào?')}
      </Text>
    </>
  );

  return (
    <View testID="home-header-panel" style={[styles.panel, { paddingTop }]}>
      <View style={styles.topRow}>
        <Text style={styles.wordmark} accessibilityRole="header">
          {t('Sổ Quỹ')}
        </Text>
        <View style={styles.actions}>
          {onAvatarPress ? (
            <Pressable
              testID="home-avatar"
              onPress={onAvatarPress}
              accessibilityRole="button"
              accessibilityLabel={t('Mở hồ sơ')}
              style={({ pressed }) => (pressed ? styles.pressed : undefined)}
            >
              {avatar}
            </Pressable>
          ) : (
            avatar
          )}
        </View>
      </View>

      {onAvatarPress ? (
        // Bấm lời chào cũng mở Hồ sơ
        <Pressable
          onPress={onAvatarPress}
          accessibilityRole="button"
          accessibilityLabel={t('Chào {name}, mở hồ sơ', { name })}
          style={({ pressed }) => [styles.greeting, pressed && styles.pressed]}
        >
          {greeting}
        </Pressable>
      ) : (
        <View style={styles.greeting}>{greeting}</View>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  panel: {
    // Nằm thẳng trên nền kem / cacao (không tấm nền riêng).
    // Chữ/nút không vào vùng tai thỏ nhờ paddingTop = headerPaddingTop(insets.top).
    backgroundColor: 'transparent',
    paddingBottom: Spacing.homeHeaderPaddingBottom,
    paddingHorizontal: Spacing.homeHeaderPadding, // = homeGutter
    gap: Spacing[3],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wordmark: {
    color: c.brand.primary,
    fontFamily: FontFamily.display,
    fontSize: 28,
    lineHeight: displayLineHeight(28),
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  pressed: {
    opacity: 0.7,
  },
  // B+: ô vuông bo tròn viền mực + bóng cứng (sticker)
  avatar: {
    width: ICON_BOX,
    height: ICON_BOX,
    borderRadius: Radius.lg,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    ...stickerShadow(c, 2),
  },
  avatarFallback: {
    width: ICON_BOX,
    height: ICON_BOX,
    borderRadius: Radius.lg,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    backgroundColor: c.brand.accent,
    justifyContent: 'center',
    alignItems: 'center',
    ...stickerShadow(c, 2),
  },
  avatarInitial: {
    color: c.brand.onAccent,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.lg,
  },
  greeting: {
    gap: 2,
  },
  hello: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'Inter_600SemiBold',
    fontSize: Typography.size.base,
  },
  headline: {
    color: c.brand.textOnDark,
    fontFamily: FontFamily.display,
    fontSize: 28,
    lineHeight: displayLineHeight(28),
  },
}));

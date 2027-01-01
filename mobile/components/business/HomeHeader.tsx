import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { FontFamily, Radius, Spacing, Typography, displayLineHeight } from '@/design/tokens';
import { nameInitial } from '@/lib/format/fullName';
import { resolveMediaUrl } from '@/lib/format/mediaUrl';
import { t } from '@/lib/i18n';
import { makeStyles } from '@/theme/makeStyles';

interface HomeHeaderProps {
  name: string;
  avatarUrl?: string | null;
  /** Có thì ô avatar VÀ khối lời chào bấm được — mở màn Cá nhân */
  onAvatarPress?: () => void;
  /** Chiều cao vùng thanh trạng thái / tai thỏ (`insets.top`): nền cam tràn lên dưới nó, chữ nằm dưới nó */
  topInset?: number;
}

const AVATAR_SIZE = 46;

/** Đầu màn danh sách quỹ: nền cam, "Xin chào," + tên, ảnh đại diện. Nhận data qua props. */
export function HomeHeader({ name, avatarUrl, onAvatarPress, topInset = 0 }: HomeHeaderProps) {
  const styles = useStyles();
  const avatarUri = resolveMediaUrl(avatarUrl);
  const avatar = avatarUri ? (
    <Image source={{ uri: avatarUri }} style={styles.avatar} />
  ) : (
    <View style={[styles.avatar, styles.avatarFallback]}>
      <Text style={styles.initial}>{nameInitial(name)}</Text>
    </View>
  );
  const greeting = (
    <>
      <Text style={styles.hello}>{t('Xin chào,')}</Text>
      <Text style={styles.name} numberOfLines={1}>
        {name}
      </Text>
    </>
  );

  return (
    <View testID="home-header-panel" style={[styles.panel, { paddingTop: topInset + Spacing[4] }]}>
      {onAvatarPress ? (
        <>
          <Pressable
            onPress={onAvatarPress}
            accessibilityRole="button"
            accessibilityLabel={t('Chào {name}, mở hồ sơ', { name })}
            style={({ pressed }) => [styles.greeting, pressed && styles.pressed]}
          >
            {greeting}
          </Pressable>
          <Pressable
            testID="home-avatar"
            onPress={onAvatarPress}
            accessibilityRole="button"
            accessibilityLabel={t('Mở hồ sơ')}
            style={({ pressed }) => (pressed ? styles.pressed : undefined)}
          >
            {avatar}
          </Pressable>
        </>
      ) : (
        <>
          <View style={styles.greeting}>{greeting}</View>
          {avatar}
        </>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  panel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    paddingHorizontal: Spacing[5],
    // Thân trắng của màn đè lên 30
    paddingBottom: 30 + Spacing[5],
    backgroundColor: c.brand.primary,
  },
  greeting: {
    flex: 1,
    minHeight: Spacing.minTouchTarget,
    justifyContent: 'center',
  },
  hello: {
    color: c.brand.onPrimary,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
  },
  name: {
    color: c.brand.onPrimary,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.xl,
    lineHeight: displayLineHeight(Typography.size.xl),
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: Radius.full,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.brand.ink,
  },
  initial: {
    color: c.brand.onInk,
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.size.lg,
  },
  pressed: {
    opacity: 0.7,
  },
}));

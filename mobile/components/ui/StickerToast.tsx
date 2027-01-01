import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spacing, Typography } from '@/design/tokens';
import { STICKER_BORDER, stickerShadow } from '@/theme/controls';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { t } from '@/lib/i18n';

interface StickerToastProps {
  message: string;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  /** Khoảng cách từ mép trên (đã gồm vùng tai thỏ) */
  top: number;
  onDismiss: () => void;
}

/**
 * Thông báo nổi kiểu B+ (thẻ kem viền mực + bóng cứng, ô icon vàng) trượt xuống từ trên — thay popup hệ thống.
 * Chạm để ẩn. Không chặn chạm phần còn lại của màn (chỉ chiếm đúng vùng thẻ).
 */
export function StickerToast({ message, icon = 'checkmark', top, onDismiss }: StickerToastProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(progress, { toValue: 1, useNativeDriver: true, bounciness: 6 }).start();
  }, [progress]);

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] });

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.wrap, { top, opacity: progress, transform: [{ translateY }] }]}
    >
      <Pressable
        onPress={onDismiss}
        style={styles.card}
        accessibilityRole="alert"
        accessibilityLabel={message}
        accessibilityHint={t('Chạm để ẩn')}
        accessibilityLiveRegion="polite"
        testID="app-toast"
      >
        <View style={styles.iconBox}>
          <Ionicons name={icon} size={16} color={colors.brand.onAccent} />
        </View>
        <Text style={styles.text} numberOfLines={3}>
          {message}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: {
    position: 'absolute',
    left: Spacing.homeGutter,
    right: Spacing.homeGutter,
    alignItems: 'center',
    zIndex: 1000,
    elevation: 1000,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    minHeight: 52,
    maxWidth: 420,
    paddingVertical: Spacing[2],
    paddingLeft: Spacing[2],
    paddingRight: Spacing[4],
    borderRadius: 18,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    backgroundColor: c.brand.surface,
    ...stickerShadow(c, 3),
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    backgroundColor: c.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flexShrink: 1,
    color: c.brand.textOnDark,
    fontFamily: 'Inter_600SemiBold',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm + 2,
  },
}));

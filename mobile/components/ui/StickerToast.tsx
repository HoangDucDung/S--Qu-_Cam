import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { stickerShadow } from '@/theme/controls';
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
 * Thông báo nổi (thẻ màu mực, bóng mềm) trượt xuống từ trên — thay popup hệ thống.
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
        <Ionicons name={icon} size={22} color={colors.brand.primary} />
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
    gap: 10,
    minHeight: 52,
    maxWidth: 420,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: Radius.xl,
    backgroundColor: c.brand.ink,
    ...stickerShadow(c),
  },
  text: {
    flexShrink: 1,
    color: c.brand.onInk,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.icon,
    lineHeight: Typography.lineHeight.sm + 2,
  },
}));

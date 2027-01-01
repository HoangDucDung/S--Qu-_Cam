import React from 'react';
import { Image, Text, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';

import chickDream from '@/assets/illustrations/chick-dream.png';
import chickHungry from '@/assets/illustrations/chick-hungry.png';
import chickRide from '@/assets/illustrations/chick-ride.png';
import chickTakoyaki from '@/assets/illustrations/chick-takoyaki.png';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { STICKER_BORDER, stickerShadow } from '@/theme/controls';

/** Các cảnh gà con (B+ "Sticker Pop × gà con") — hình minh hoạ tạm, thay ảnh trong `assets/illustrations` khi có bộ nhận diện riêng */
// dream: Đăng nhập · takoyaki: Đăng ký · ride: Xác thực · hungry: Trạng thái trống
export type ChickVariant = 'dream' | 'hungry' | 'ride' | 'takoyaki';

const SCENES: Record<ChickVariant, { source: ImageSourcePropType; ratio: number }> = {
  dream: { source: chickDream, ratio: 356 / 471 },
  hungry: { source: chickHungry, ratio: 448 / 490 },
  ride: { source: chickRide, ratio: 535 / 506 },
  takoyaki: { source: chickTakoyaki, ratio: 538 / 524 },
};

interface ChickSceneProps {
  variant?: ChickVariant;
  /** Bề ngang hình (cao tự tính theo tỉ lệ ảnh) */
  width?: number;
  /** Lời gà con nói trong bong bóng sticker (bỏ trống → không có bong bóng) */
  bubble?: string;
  /** Bong bóng nằm bên trái hay phải đầu gà */
  bubbleSide?: 'left' | 'right';
  /** Đốm vàng nhạt phía sau hình */
  blob?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Gà con minh hoạ cho trạng thái trống / chào mừng: đốm vàng phía sau + hình + bong bóng thoại viền mực xoay nhẹ.
 * Hình mang tính trang trí → ẩn khỏi trình đọc màn hình; lời trong bong bóng vẫn đọc được.
 */
export function ChickScene({
  variant = 'dream',
  width = 200,
  bubble,
  bubbleSide = 'right',
  blob = true,
  style,
  testID = 'chick-scene',
}: ChickSceneProps) {
  const styles = useStyles();
  const scene = SCENES[variant];
  const height = Math.round(width / scene.ratio);

  return (
    <View style={[styles.wrap, { width, height }, style]} testID={testID}>
      {blob ? <View style={[styles.blob, { width: width * 1.15, height: height * 0.8, left: -width * 0.075 }]} /> : null}
      <Image
        source={scene.source}
        style={{ width, height }}
        resizeMode="contain"
        accessible={false}
        importantForAccessibility="no"
        testID={`${testID}-image`}
      />
      {bubble ? (
        <View style={[styles.bubble, bubbleSide === 'right' ? styles.bubbleRight : styles.bubbleLeft]}>
          <Text style={styles.bubbleText} numberOfLines={2}>
            {bubble}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: {
    alignSelf: 'center',
  },
  blob: {
    position: 'absolute',
    bottom: 0,
    borderRadius: Radius.full,
    backgroundColor: c.brand.accentSoft,
  },
  bubble: {
    position: 'absolute',
    top: -Spacing[2],
    maxWidth: 180,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1] + 2,
    backgroundColor: c.brand.bubble,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    ...stickerShadow(c, 2),
  },
  bubbleRight: {
    right: -Spacing[5],
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 4,
    transform: [{ rotate: '5deg' }],
  },
  bubbleLeft: {
    left: -Spacing[5],
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 16,
    transform: [{ rotate: '-5deg' }],
  },
  bubbleText: {
    color: c.brand.onBubble,
    fontFamily: 'Inter_600SemiBold',
    fontSize: Typography.size.sm,
  },
}));

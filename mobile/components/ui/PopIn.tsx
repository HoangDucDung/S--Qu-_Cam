import React, { useEffect, useRef } from 'react';
import { Animated, type StyleProp, type ViewStyle } from 'react-native';

interface PopInProps {
  children: React.ReactNode;
  /** false → hiện ngay, không hiệu ứng (VD máy bật "Giảm chuyển động") */
  animate?: boolean;
  /** Chờ trước khi bật ra (ms) */
  delayMs?: number;
  style?: StyleProp<ViewStyle>;
}

/** Bọc nội dung: phóng từ nhỏ lên kích thước thật kèm nảy nhẹ + hiện dần — chạy một lần khi gắn vào */
export function PopIn({ children, animate = true, delayMs = 0, style }: PopInProps) {
  const progress = useRef(new Animated.Value(animate ? 0 : 1)).current;

  useEffect(() => {
    if (!animate) return;
    const animation = Animated.sequence([
      Animated.delay(delayMs),
      Animated.spring(progress, { toValue: 1, friction: 6, tension: 120, useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [animate, delayMs, progress]);

  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });
  const opacity = progress.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' });

  return <Animated.View style={[style, { opacity, transform: [{ scale }] }]}>{children}</Animated.View>;
}

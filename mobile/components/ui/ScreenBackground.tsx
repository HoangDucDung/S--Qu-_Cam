import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { useTheme } from '@/theme/useTheme';

/**
 * Nền màn pha gradient vàng theo giao diện: Tối = vàng đồng → đen than; Sáng = vàng champagne → kem → trắng ngà.
 * Tối = quầng vàng → xanh navy. Thêm ánh vàng chéo từ góc trên phải (`gradient.sheen`) và quầng hổ phách
 * góc dưới trái (`gradient.glow`) để không còn góc tối; đáy trở lại `mid` cho nền đều màu.
 * Đặt là PHẦN TỬ ĐẦU TIÊN trong View gốc của màn (absolute, nằm dưới nội dung). Nền đặc của View gốc
 * (= `gradient.bottom`) giữ nguyên để hiệu ứng chuyển màn không lộ màn phía sau.
 */
export function ScreenBackground() {
  const { colors } = useTheme();
  const g = colors.brand.gradient;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={[g.top, g.mid, g.bottom, g.mid]}
        locations={[0, 0.3, 0.65, 1]}
        style={StyleSheet.absoluteFill}
        testID="screen-background"
      />
      <LinearGradient
        colors={[g.sheen, 'transparent']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.35, y: 0.45 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[g.glow, 'transparent']}
        start={{ x: 0, y: 1 }}
        end={{ x: 0.6, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

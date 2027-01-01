import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

interface FundCardsArtProps {
  /** Màu vành quanh mỗi thẻ — trùng màu nền phía sau để các thẻ tách nhau */
  ringColor: string;
  style?: StyleProp<ViewStyle>;
}

const ART_SIZE = 92;
/** Màu riêng của hình vẽ (thuộc hình minh hoạ, không phải màu giao diện) */
const ART = { ink: '#1F1206', hot: '#FF5C00', sun: '#FFD439', white: '#FFFFFF' } as const;

/** Ba thẻ loại quỹ xếp chồng (du lịch, gia đình, câu lạc bộ). Chỉ trang trí → ẩn với trình đọc màn hình. */
export function FundCardsArt({ ringColor, style }: FundCardsArtProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { travel, family, club } = colors.brand.fundType;
  const ring = { borderColor: ringColor };
  return (
    <View
      style={[styles.wrap, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="fund-cards-art"
    >
      <View style={[styles.card, styles.left, ring, { backgroundColor: travel }]}>
        <Svg width={ART_SIZE} height={ART_SIZE} viewBox="0 0 120 120">
          <Circle cx={88} cy={32} r={17} fill={ART.sun} />
          <Path d="M4 100L46 30q4-6 8 0l42 70z" fill={ART.hot} />
          <Path d="M33 52L46 30q4-6 8 0l13 22-9 7-8-7-8 7z" fill={ART.white} />
          <Path d="M50 100l27-42q4-6 8 0l29 42z" fill={ART.ink} />
          <Path d="M68 72l9-14q4-6 8 0l10 14-7 5-7-5-6 5z" fill={ART.white} />
          <Path d="M4 100h110" stroke={ART.ink} strokeWidth={6} strokeLinecap="round" />
        </Svg>
      </View>
      <View style={[styles.card, styles.right, ring, { backgroundColor: family }]}>
        <Svg width={ART_SIZE} height={ART_SIZE} viewBox="0 0 120 120">
          <Path d="M84 24h12v26H84z" fill={ART.ink} />
          <Path d="M24 54h72v44a8 8 0 0 1-8 8H32a8 8 0 0 1-8-8z" fill={ART.white} />
          <Path d="M14 60L60 20l46 40" fill="none" stroke={ART.hot} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M66 106V82a10 10 0 0 1 20 0v24z" fill={ART.ink} />
          <Path d="M44 90c-16-11-9-21-2-18l2 2 2-2c7-3 14 7-2 18z" fill={ART.hot} />
        </Svg>
      </View>
      <View style={[styles.card, styles.center, ring, { backgroundColor: club }]}>
        <Svg width={ART_SIZE} height={ART_SIZE} viewBox="0 0 120 120">
          <G transform="rotate(28 60 60)">
            <Path d="M26 18q8-8 17 0 8-8 17 0 8-8 17 0 9-8 17 0L77 76H43z" fill={ART.white} />
            <Path d="M43 18l8 58M60 18v58M77 18l-8 58M33 44h54" stroke={ART.ink} strokeWidth={3.5} fill="none" />
            <Rect x={39} y={72} width={42} height={11} rx={4} fill={ART.ink} />
            <Path d="M41 83h38v4a19 19 0 0 1-38 0z" fill={ART.hot} />
          </G>
        </Svg>
      </View>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  wrap: {
    width: 260,
    height: 176,
  },
  // 130 × 140 cộng vành 5 mỗi phía
  card: {
    position: 'absolute',
    width: 140,
    height: 150,
    borderRadius: 35,
    borderWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  left: {
    left: -14,
    top: 21,
    transform: [{ rotate: '-13deg' }],
  },
  right: {
    left: 134,
    top: 21,
    transform: [{ rotate: '12deg' }],
  },
  center: {
    left: 60,
    top: 3,
    transform: [{ rotate: '-2deg' }],
  },
}));

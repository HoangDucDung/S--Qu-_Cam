import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { FundTypeArt } from '@/components/ui/FundTypeArt';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

interface FundCardsArtProps {
  /** Màu vành quanh mỗi thẻ — trùng màu nền phía sau để các thẻ tách nhau */
  ringColor: string;
  style?: StyleProp<ViewStyle>;
}

const ART_SIZE = 92;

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
        <FundTypeArt type="travel" size={ART_SIZE} />
      </View>
      <View style={[styles.card, styles.right, ring, { backgroundColor: family }]}>
        <FundTypeArt type="family" size={ART_SIZE} />
      </View>
      <View style={[styles.card, styles.center, ring, { backgroundColor: club }]}>
        <FundTypeArt type="club" size={ART_SIZE} />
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

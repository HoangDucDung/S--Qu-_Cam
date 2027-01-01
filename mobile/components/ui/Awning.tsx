import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { makeStyles } from '@/theme/makeStyles';
import { STICKER_BORDER } from '@/theme/controls';

/** Số sọc mặc định (chẵn → hai đầu khác màu, cân đối) */
const DEFAULT_STRIPES = 10;
const SCALLOP_HEIGHT = 10;

interface AwningProps {
  /** Số sọc */
  stripes?: number;
  /** Style phần sọc (VD `height`, hoặc `flex: 1` để giãn theo khối cha) */
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Mái hiên sọc kiểu quầy hàng (B+ "Sticker Pop × gà con"): sọc màu chính / kem, viền mực dưới chân,
 * diềm nửa tròn bên dưới. Thuần trang trí — ẩn khỏi trình đọc màn hình.
 */
export function Awning({ stripes = DEFAULT_STRIPES, style, testID }: AwningProps) {
  const styles = useStyles();
  const items = Array.from({ length: stripes }, (_, i) => i);
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" testID={testID}>
      <View style={[styles.stripes, style]}>
        {items.map((i) => (
          <View key={i} style={[styles.stripe, i % 2 === 0 ? styles.dark : styles.light]} />
        ))}
      </View>
      <View style={styles.scallops}>
        {items.map((i) => (
          <View key={i} style={[styles.scallop, i % 2 === 0 ? styles.dark : styles.light]} />
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  stripes: {
    height: 26,
    flexDirection: 'row',
    borderBottomWidth: STICKER_BORDER,
    borderBottomColor: c.brand.ink,
  },
  stripe: {
    flex: 1,
  },
  dark: {
    backgroundColor: c.brand.primary,
  },
  light: {
    backgroundColor: c.brand.surface,
  },
  // Diềm: mỗi sọc kết thúc bằng một nửa hình tròn viền mực
  scallops: {
    flexDirection: 'row',
    height: SCALLOP_HEIGHT,
  },
  scallop: {
    flex: 1,
    borderBottomLeftRadius: SCALLOP_HEIGHT * 2,
    borderBottomRightRadius: SCALLOP_HEIGHT * 2,
    borderWidth: STICKER_BORDER,
    borderTopWidth: 0,
    borderColor: c.brand.ink,
  },
}));

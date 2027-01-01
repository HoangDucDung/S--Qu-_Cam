import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { CoinsArt } from '@/components/ui/Illustration';
import { FontFamily, Radius, Spacing, Typography, displayLineHeight } from '@/design/tokens';
import { t } from '@/lib/i18n';
import { makeStyles } from '@/theme/makeStyles';

interface HomeHeaderProps {
  name: string;
  /** Bấm lời chào — mở màn Cá nhân */
  onGreetingPress: () => void;
  /** Tổng số dư đã định dạng (VD "0 đ") */
  totalBalance: string;
  /** Nhãn dưới số dư (VD "Chưa có quỹ nào"); null = chưa biết, đang tải */
  fundSummary: string | null;
  /** Chiều cao vùng thanh trạng thái / tai thỏ (`insets.top`): nền cam tràn lên dưới nó, chữ nằm dưới nó */
  topInset?: number;
}

/** Cạnh khung hình (khung vẽ 300, tỉ lệ 1.25) và vị trí: khớp hình 250 × 250 đặt ở right -46, top 14 của bản thiết kế */
const ART_SIZE = 375;
const ART_OFFSET = { right: -158.5, top: -78.5 } as const;
const HERO_SIZE = 34;

/** Đầu màn danh sách quỹ: nền cam, hình đồng xu, lời chào, tổng số dư, nhãn số quỹ. Nhận data qua props. */
export function HomeHeader({ name, onGreetingPress, totalBalance, fundSummary, topInset = 0 }: HomeHeaderProps) {
  const styles = useStyles();
  return (
    <View testID="home-header-panel" style={[styles.panel, { paddingTop: topInset + Spacing[5] }]}>
      <View
        style={[styles.art, { top: topInset + ART_OFFSET.top }]}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <CoinsArt size={ART_SIZE} />
      </View>
      <Pressable
        onPress={onGreetingPress}
        accessibilityRole="button"
        accessibilityLabel={t('Chào {name}, mở hồ sơ', { name })}
        style={({ pressed }) => [styles.greeting, pressed && styles.pressed]}
      >
        <Text style={styles.hello}>{t('Xin chào,')}</Text>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
      </Pressable>
      <Text style={styles.balanceLabel}>{t('Tổng số dư')}</Text>
      <Text style={styles.balance} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
        {totalBalance}
      </Text>
      {/* Chưa có chữ vẫn giữ chỗ để thân màn không nhảy */}
      <View style={[styles.tag, !fundSummary && styles.hidden]}>
        <Text style={styles.tagText}>{fundSummary ?? ' '}</Text>
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  panel: {
    overflow: 'hidden',
    paddingHorizontal: Spacing[5],
    // Thân trắng của màn đè lên 30
    paddingBottom: 30 + Spacing[6],
    backgroundColor: c.brand.primary,
  },
  art: {
    position: 'absolute',
    right: ART_OFFSET.right,
  },
  greeting: {
    alignSelf: 'flex-start',
    maxWidth: '70%',
    minHeight: Spacing.minTouchTarget,
    justifyContent: 'center',
  },
  hello: {
    color: c.brand.onPrimary,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm,
  },
  name: {
    color: c.brand.onPrimary,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.md,
    lineHeight: displayLineHeight(Typography.size.md),
  },
  balanceLabel: {
    marginTop: 40,
    color: c.brand.onPrimary,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
  },
  balance: {
    color: c.brand.onPrimary,
    fontFamily: FontFamily.display,
    fontSize: HERO_SIZE,
    lineHeight: displayLineHeight(HERO_SIZE),
    letterSpacing: -1.2,
  },
  tag: {
    alignSelf: 'flex-start',
    marginTop: Spacing[2],
    paddingHorizontal: 10,
    paddingVertical: Spacing[1],
    borderRadius: Radius.full,
    backgroundColor: c.brand.ink,
  },
  tagText: {
    color: c.brand.onInk,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.xs,
    lineHeight: Typography.lineHeight.xs,
  },
  hidden: {
    opacity: 0,
  },
  pressed: {
    opacity: 0.7,
  },
}));

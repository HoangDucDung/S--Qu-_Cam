import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FundActions } from '@/components/business/FundActions';
import { FundPicture } from '@/components/business/FundPicture';
import { FundScreenState } from '@/components/business/FundScreenState';
import { Button } from '@/components/ui/Button';
import { PopIn } from '@/components/ui/PopIn';
import { FontFamily, Radius, Spacing, Typography, displayLineHeight } from '@/design/tokens';
import { useFund } from '@/hooks/business/useFunds';
import { formatMoney } from '@/lib/format/fund';
import { t } from '@/lib/i18n';
import { stickerShadow } from '@/theme/controls';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

/** Mảnh giấy màu trang trí: [trái %, trên px, góc xoay] */
const CONFETTI = [
  [8, 40, 20], [20, 110, -30], [84, 54, 40], [91, 150, 12], [6, 230, 55],
  [88, 262, -20], [30, 30, 70], [70, 24, 15], [14, 330, 10], [82, 344, 48],
] as const;

/** Bước ngay sau khi tạo quỹ (FR-005): mời thành viên, hoặc vào thẳng quỹ */
export default function InviteToFundScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useFund(id);
  const fund = query.data;

  if (!fund) return <FundScreenState error={query.error} onRetry={query.refetch} onBack={() => router.dismissTo('/(tabs)')} />;
  const openFund = { pathname: '/funds/[id]', params: { id } } as const;
  if (!fund.isOwner) return <Redirect href={openFund} />;

  const { travel, club, family, other } = colors.brand.fundType;
  const confettiColors = [other, colors.brand.surface, colors.brand.ink, travel, family, club];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} bounces={false} showsVerticalScrollIndicator={false}>
      <View style={[styles.hero, { paddingTop: insets.top + Spacing[6] }]}>
        <View style={styles.confettiLayer} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {CONFETTI.map(([left, top, rotate], index) => (
            <View
              key={index}
              style={[
                index % 3 ? styles.strip : styles.dot,
                {
                  left: `${left}%`,
                  top: insets.top + top,
                  backgroundColor: confettiColors[index % confettiColors.length],
                  transform: [{ rotate: `${rotate}deg` }],
                },
              ]}
            />
          ))}
        </View>
        <PopIn>
          <View style={[styles.card, { backgroundColor: colors.brand.fundType[fund.type] }]}>
            <FundPicture type={fund.type} imageUri={fund.imageUrl} imageSize={104} artSize={112} />
            <Text style={styles.cardName}>{fund.name}</Text>
            <Text style={styles.cardBalance}>{formatMoney(fund.balance)}</Text>
          </View>
        </PopIn>
        <Text style={styles.title} accessibilityRole="header">
          {t('Quỹ đã sẵn sàng')}
        </Text>
        <Text style={styles.subtitle}>{t('Bạn là chủ quỹ và giữ tiền của quỹ. Giờ hãy mời mọi người vào.')}</Text>
      </View>

      <View style={[styles.sheet, { paddingBottom: insets.bottom + Spacing[6] }]}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {t('Mời thành viên')}
        </Text>
        <FundActions
          actions={[
            { icon: 'link-outline', label: t('Gửi link'), feature: t('Mời thành viên') },
            { icon: 'qr-code-outline', label: t('Quét mã QR'), feature: t('Mời thành viên') },
            { icon: 'person-outline', label: t('Thêm bằng tên'), feature: t('Thành viên chưa có tài khoản') },
          ]}
        />
        <Button
          title={t('Vào quỹ')}
          variant="dark"
          onPress={() => router.replace(openFund)}
          iconRight={<Ionicons name="arrow-forward" size={22} color={colors.brand.onInk} />}
          testID="invite-open-fund"
        />
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((c) => ({
  screen: {
    flex: 1,
    backgroundColor: c.brand.primary,
  },
  content: {
    flexGrow: 1,
  },
  hero: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing[5],
    paddingBottom: 54,
  },
  confettiLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  strip: {
    position: 'absolute',
    width: 10,
    height: 20,
    borderRadius: 4,
  },
  dot: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  card: {
    width: 190,
    alignItems: 'center',
    gap: 10,
    padding: 18,
    borderRadius: 34,
    transform: [{ rotate: '-5deg' }],
    ...stickerShadow(c),
  },
  cardName: {
    color: c.brand.onFundType,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
    textAlign: 'center',
  },
  cardBalance: {
    color: c.brand.onFundType,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.base,
    lineHeight: displayLineHeight(Typography.size.base),
  },
  title: {
    marginTop: 28,
    color: c.brand.onPrimary,
    fontFamily: FontFamily.display,
    fontSize: 24,
    lineHeight: displayLineHeight(24),
    textAlign: 'center',
  },
  subtitle: {
    maxWidth: 290,
    marginTop: 6,
    color: c.brand.onPrimary,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
    textAlign: 'center',
  },
  sheet: {
    marginTop: -30,
    paddingTop: 26,
    paddingHorizontal: Spacing[5],
    gap: 18,
    backgroundColor: c.brand.background,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
  },
  sectionTitle: {
    color: c.brand.textOnDark,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.md,
    lineHeight: displayLineHeight(Typography.size.md),
  },
}));

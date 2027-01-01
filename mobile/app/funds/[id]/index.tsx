import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FloatingTabBar } from '@/components/business/FloatingTabBar';
import { FundActions } from '@/components/business/FundActions';
import { FundPicture } from '@/components/business/FundPicture';
import { FundScreenState } from '@/components/business/FundScreenState';
import { PillAction } from '@/components/ui/PillAction';
import { RoundIconButton } from '@/components/ui/RoundIconButton';
import { SettingsGroup } from '@/components/ui/SettingsGroup';
import { SettingsRow } from '@/components/ui/SettingsRow';
import { tabBarTotalHeight } from '@/constants/layout';
import { FontFamily, Radius, Spacing, Typography, displayLineHeight } from '@/design/tokens';
import { useFund } from '@/hooks/business/useFunds';
import { showComingSoon } from '@/lib/feedback';
import { formatMoney, fundTypeName } from '@/lib/format/fund';
import { t } from '@/lib/i18n';
import { goBackOr } from '@/lib/navigation';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

/**
 * Trang chi tiết quỹ (FR-034) với thanh điều hướng riêng của quỹ (FR-027). Số liệu là thật; các chức năng khác mới có
 * khung, bấm vào thì báo đang phát triển (FR-032).
 */
export default function FundScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useFund(id);
  const fund = query.data;
  const goBack = () => goBackOr('/(tabs)');

  // Quỹ không còn hoặc đã rời quỹ → báo lỗi, không để lại số liệu cũ
  if (!fund) return <FundScreenState error={query.error} onRetry={query.refetch} onBack={goBack} />;

  const accent = colors.brand.fundType[fund.type];
  const soon = (feature: string) => () => showComingSoon(feature);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        testID="fund-detail"
      >
        <View style={[styles.header, { backgroundColor: accent, paddingTop: insets.top + Spacing[5] }]}>
          <View style={[styles.picture, { top: insets.top + (fund.imageUrl ? 84 : 74) }]}>
            <FundPicture type={fund.type} imageUri={fund.imageUrl} imageSize={104} artSize={124} />
          </View>
          <View style={styles.topRow}>
            <RoundIconButton icon="chevron-back" label={t('Về danh sách quỹ')} onPress={goBack} />
            {fund.isOwner ? (
              <PillAction
                icon="pencil-outline"
                label={t('Sửa quỹ')}
                onPress={() => router.push({ pathname: '/funds/[id]/edit', params: { id } })}
                testID="fund-detail-edit"
              />
            ) : null}
          </View>
          <View style={styles.identity}>
            <Text style={styles.name} accessibilityRole="header" numberOfLines={3}>
              {fund.name}
            </Text>
            <Text style={styles.meta}>
              {t('{type}, {count} người', {
                type: fundTypeName(fund.type, fund.customTypeName),
                count: fund.memberCount,
              })}
            </Text>
          </View>
          <Text style={styles.balanceLabel}>{t('Số dư')}</Text>
          <Text style={styles.balance} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
            {formatMoney(fund.balance)}
          </Text>
          <View style={styles.tags}>
            <Text style={styles.tag}>{t('Tổng thu {amount}', { amount: formatMoney(fund.totalIncome) })}</Text>
            <Text style={styles.tag}>{t('Tổng chi {amount}', { amount: formatMoney(fund.totalExpense) })}</Text>
          </View>
        </View>

        <View style={[styles.sheet, { paddingBottom: tabBarTotalHeight(insets.bottom) + Spacing[6] }]}>
          <FundActions
            actions={[
              { icon: 'arrow-down-outline', label: t('Ghi thu'), feature: t('Ghi nhận tiền đóng') },
              { icon: 'arrow-up-outline', label: t('Ghi chi'), feature: t('Ghi khoản chi') },
              { icon: 'checkmark-outline', label: t('Chờ duyệt'), feature: t('Duyệt thu chi') },
              // Chỉ chủ quỹ mời người
              ...(fund.isOwner
                ? [{ icon: 'person-add-outline' as const, label: t('Mời'), feature: t('Mời thành viên') }]
                : []),
            ]}
          />
          {fund.description ? <Text style={styles.description}>{fund.description}</Text> : null}

          <View>
            <SectionTitle>{t('Giao dịch gần đây')}</SectionTitle>
            {/* API chưa trả giao dịch. `isTypeLocked` = đã từng có giao dịch → không được nói là chưa có */}
            <Text style={styles.emptyText}>
              {fund.isTypeLocked ? t('Danh sách giao dịch đang được phát triển.') : t('Chưa có khoản thu chi nào.')}
            </Text>
          </View>

          <View>
            <SectionTitle>{t('Thành viên và thu tiền')}</SectionTitle>
            <SettingsGroup>
              <SettingsRow
                grouped
                icon="people-outline"
                label={t('Danh sách thành viên')}
                description={t('Xem từng người đã đóng bao nhiêu, còn thiếu bao nhiêu')}
                onPress={soon(t('Danh sách thành viên'))}
              />
              <SettingsRow
                grouped
                icon="calendar-outline"
                label={t('Tạo đợt thu')}
                description={t('Đặt tên, số tiền mỗi người, hạn đóng')}
                onPress={soon(t('Tạo đợt thu'))}
              />
              <SettingsRow
                grouped
                icon="qr-code-outline"
                label={t('Mã QR chuyển khoản')}
                description={t('QR điền sẵn số tiền và nội dung cho từng người')}
                onPress={soon(t('Mã QR chuyển khoản'))}
              />
              <SettingsRow
                grouped
                icon="chatbox-ellipses-outline"
                label={t('Lời nhắc soạn sẵn')}
                description={t('Tạo tin nhắn lịch sự kèm QR để gửi qua Zalo, Messenger')}
                onPress={soon(t('Lời nhắc soạn sẵn'))}
              />
            </SettingsGroup>
          </View>

          <View>
            <SectionTitle>{t('Theo dõi và tổng kết')}</SectionTitle>
            <SettingsGroup>
              <SettingsRow
                grouped
                icon="time-outline"
                label={t('Nhật ký chỉnh sửa')}
                description={t('Ai đổi gì, lúc nào; không ai xóa được')}
                onPress={soon(t('Nhật ký chỉnh sửa'))}
              />
              <SettingsRow
                grouped
                icon="link-outline"
                label={t('Link xem quỹ')}
                description={t('Xem quỹ trên trình duyệt, không cần cài ứng dụng')}
                onPress={soon(t('Link xem quỹ'))}
              />
              <SettingsRow
                grouped
                icon="swap-horizontal-outline"
                label={t('Tính phần dư, phần thiếu')}
                description={t('Mỗi người được hoàn lại hoặc cần đóng thêm bao nhiêu')}
                onPress={soon(t('Tính phần dư, phần thiếu'))}
              />
            </SettingsGroup>
          </View>
        </View>
      </ScrollView>

      <FloatingTabBar
        accent={accent}
        testID="fund-tab-bar"
        items={[
          { key: 'overview', label: t('Tổng quan'), icon: 'wallet-outline', iconFocused: 'wallet-outline', focused: true, onPress: () => {} },
          { key: 'transactions', label: t('Giao dịch'), icon: 'list-outline', iconFocused: 'list-outline', focused: false, onPress: soon(t('Lịch sử giao dịch')) },
          { key: 'dues', label: t('Đóng tiền'), icon: 'arrow-down-outline', iconFocused: 'arrow-down-outline', focused: false, onPress: soon(t('Trạng thái đóng quỹ')) },
          { key: 'reports', label: t('Báo cáo'), icon: 'bar-chart-outline', iconFocused: 'bar-chart-outline', focused: false, onPress: soon(t('Biểu đồ số dư')) },
          { key: 'more', label: t('Thêm'), icon: 'grid-outline', iconFocused: 'grid-outline', focused: false, onPress: soon(t('Thêm')) },
        ]}
      />
    </View>
  );
}

function SectionTitle({ children }: { children: string }) {
  const styles = useStyles();
  return (
    <Text style={styles.sectionTitle} accessibilityRole="header">
      {children}
    </Text>
  );
}

const TEXT_MAX_WIDTH = 215;
const HERO_SIZE = 34;

const useStyles = makeStyles((c) => ({
  screen: {
    flex: 1,
    backgroundColor: c.brand.background,
  },
  content: {
    flexGrow: 1,
  },
  header: {
    overflow: 'hidden',
    paddingHorizontal: Spacing[5],
    paddingBottom: 54,
  },
  picture: {
    position: 'absolute',
    right: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  identity: {
    minHeight: 86,
    marginTop: Spacing[5],
  },
  name: {
    maxWidth: TEXT_MAX_WIDTH,
    color: c.brand.onFundType,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.xl,
    lineHeight: displayLineHeight(Typography.size.xl),
  },
  meta: {
    maxWidth: TEXT_MAX_WIDTH,
    marginTop: Spacing[1],
    color: c.brand.onFundType,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm,
  },
  balanceLabel: {
    marginTop: 14,
    color: c.brand.onFundType,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
  },
  balance: {
    color: c.brand.onFundType,
    fontFamily: FontFamily.display,
    fontSize: HERO_SIZE,
    lineHeight: displayLineHeight(HERO_SIZE),
    letterSpacing: -1.2,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[2],
    marginTop: Spacing[2],
  },
  tag: {
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: Spacing[1],
    borderRadius: Radius.lg,
    backgroundColor: c.brand.glass,
    color: c.brand.onFundType,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.xs,
    lineHeight: Typography.lineHeight.xs,
  },
  sheet: {
    flexGrow: 1,
    marginTop: -30,
    paddingTop: 26,
    paddingHorizontal: Spacing[5],
    gap: 26,
    backgroundColor: c.brand.background,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
  },
  description: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
  },
  sectionTitle: {
    color: c.brand.textOnDark,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.md,
    lineHeight: displayLineHeight(Typography.size.md),
  },
  emptyText: {
    marginTop: Spacing[2],
    color: c.brand.textOnDarkMuted,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
  },
}));

import React, { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { NewAccountNotice } from '@/components/auths/NewAccountNotice';
import { FundCard } from '@/components/business/FundCard';
import { HomeHeader } from '@/components/business/HomeHeader';
import { Button } from '@/components/ui/Button';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { ErrorState } from '@/components/ui/ErrorState';
import { FundCardsArt } from '@/components/ui/FundCardsArt';
import { PillAction } from '@/components/ui/PillAction';
import { ErrorMessage } from '@/constants/errorMessage';
import { tabBarTotalHeight } from '@/constants/layout';
import { FontFamily, Radius, Spacing, Typography, displayLineHeight } from '@/design/tokens';
import { useFunds } from '@/hooks/business/useFunds';
import { useProfile } from '@/hooks/business/useProfile';
import { resolveErrorMessage } from '@/lib/errors/resolveErrorMessage';
import { t } from '@/lib/i18n';
import { formatMoney } from '@/lib/format/fund';
import { accountEmailLabel } from '@/lib/format/accountEmail';
import { useAuthStore } from '@/store/auths/authStore';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

/** Danh sách quỹ: tổng số dư, thẻ từng quỹ; chưa có quỹ → mời tạo quỹ đầu tiên. */
export default function HomeScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const profile = useProfile();
  const user = useAuthStore((s) => s.user);

  // Hồ sơ chưa tải xong → tạm lấy từ phiên vừa đăng nhập. Thiếu tên → email → "Khách" (không hiện username: là mã máy)
  const account = profile.data ?? user;
  const displayName = account?.displayName.trim() || accountEmailLabel(account?.email) || t('Khách');

  const { data: funds, error: fundsError, isError: isFundsError, refetch: refetchFunds } = useFunds();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await refetchFunds();
    setIsRefreshing(false);
  }, [refetchFunds]);
  const openCreate = useCallback(() => router.push('/funds/create'), []);

  // `navigate` chỉ chuyển tab, nhấn lặp không xếp chồng màn
  const handleOpenProfile = useCallback(() => router.navigate('/profile'), []);

  return (
    <ScrollView
      testID="home-scroll-view"
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} progressViewOffset={insets.top} tintColor={colors.brand.onPrimary} />
      }
    >
      <HomeHeader
        topInset={insets.top}
        name={displayName}
        onGreetingPress={handleOpenProfile}
        // `GET /Funds` trả đủ mọi quỹ (không phân trang) nên cộng ngay trên danh sách đang hiện
        totalBalance={funds ? formatMoney(funds.reduce((total, fund) => total + fund.balance, 0)) : '…'}
        fundSummary={
          !funds ? null : funds.length ? t('{count} quỹ đang tham gia', { count: funds.length }) : t('Chưa có quỹ nào')
        }
      />
      {/* Thanh tab nổi đè lên nội dung → chừa khoảng cuối */}
      <View style={[styles.sheet, { paddingBottom: tabBarTotalHeight(insets.bottom) + Spacing[6] }]}>
        <NewAccountNotice style={styles.notice} />
        {profile.isError ? <ErrorBanner message={ErrorMessage.profile.loadFailed} /> : null}
        {funds ? (
          funds.length > 0 ? (
            <View>
              <View style={styles.listHeader}>
                <Text style={styles.listTitle} accessibilityRole="header">
                  {t('Quỹ của bạn')}
                </Text>
                <PillAction soft icon="add" label={t('Tạo quỹ')} onPress={openCreate} testID="home-create-fund" />
              </View>
              <View style={styles.grid}>
                {funds.map((fund) => (
                  <View key={fund.id} style={styles.cell}>
                    <FundCard
                      fund={fund}
                      onPress={() => router.push({ pathname: '/funds/[id]', params: { id: fund.id } })}
                      onEdit={() => router.push({ pathname: '/funds/[id]/edit', params: { id: fund.id } })}
                    />
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <View style={styles.empty} testID="home-empty-state">
              <FundCardsArt ringColor={colors.brand.background} />
              <Text style={styles.emptyTitle} accessibilityRole="header">
                {t('Tạo quỹ đầu tiên')}
              </Text>
              <Text style={styles.emptyHint}>
                {t('Chuyến đi, đội bóng, gia đình hay lớp học. Cả nhóm cùng biết tiền đi đâu.')}
              </Text>
              <Button
                title={t('Tạo quỹ')}
                accessibilityLabel={t('Tạo quỹ')}
                onPress={openCreate}
                iconRight={<Ionicons name="arrow-forward" size={22} color={colors.brand.onPrimary} />}
                style={styles.createButton}
                testID="home-create-fund"
              />
            </View>
          )
        ) : isFundsError ? (
          <ErrorState message={`${ErrorMessage.fund.listFailed} ${resolveErrorMessage(fundsError)}`} onRetry={refetchFunds} />
        ) : (
          <ActivityIndicator size="large" color={colors.brand.link} testID="funds-loading" style={styles.loading} />
        )}
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((c) => ({
  screen: {
    flex: 1,
    backgroundColor: c.brand.background,
  },
  // Thân trắng bo góc đè lên đầu màn cam
  sheet: {
    flexGrow: 1,
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[6],
    marginTop: -30,
    backgroundColor: c.brand.background,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
  },
  content: {
    flexGrow: 1,
  },
  notice: {
    marginBottom: Spacing[3],
  },
  loading: {
    paddingVertical: Spacing[10],
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  listTitle: {
    color: c.brand.textOnDark,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.md,
    lineHeight: displayLineHeight(Typography.size.md),
  },
  // Hai cột, khe 12: mỗi ô tự chừa 6 hai bên
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
    rowGap: Spacing[3],
  },
  cell: {
    width: '50%',
    paddingHorizontal: 6,
  },
  empty: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    color: c.brand.textOnDark,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.xl,
    lineHeight: displayLineHeight(Typography.size.xl),
    marginTop: Spacing[4],
    textAlign: 'center',
  },
  emptyHint: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
    marginTop: Spacing[2],
    maxWidth: 290,
    textAlign: 'center',
  },
  createButton: {
    alignSelf: 'stretch',
    marginTop: Spacing[6],
  },
}));

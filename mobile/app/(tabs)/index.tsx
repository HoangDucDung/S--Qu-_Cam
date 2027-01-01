import React, { useCallback } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { HomeHeader } from '@/components/business/HomeHeader';
import { ChickScene } from '@/components/ui/ChickScene';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { ErrorMessage } from '@/constants/errorMessage';
import { tabBarTotalHeight } from '@/constants/layout';
import { FontFamily, Spacing, Typography, displayLineHeight } from '@/design/tokens';
import { useProfile } from '@/hooks/business/useProfile';
import { t } from '@/lib/i18n';
import { useAuthStore } from '@/store/auths/authStore';
import { makeStyles } from '@/theme/makeStyles';

const EMPTY_ILLUSTRATION_WIDTH = 170;

/** Trang chủ — khung trống (lời chào + trạng thái trống); nội dung sổ quỹ đặt vào thay khối `empty`. */
export default function HomeScreen() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const profile = useProfile();
  const user = useAuthStore((s) => s.user);

  // Hồ sơ chưa tải xong → tạm lấy từ phiên vừa đăng nhập → "Khách"
  const displayName =
    profile.data?.displayName || profile.data?.username || user?.displayName || user?.username || t('Khách');
  const avatarUrl = profile.data?.avatarUrl ?? user?.avatarUrl ?? null;

  // `navigate` chỉ chuyển tab, nhấn lặp không xếp chồng màn
  const handleOpenProfile = useCallback(() => router.navigate('/profile'), []);

  return (
    <SafeAreaView style={styles.safeArea} edges={[]}>
      <HomeHeader topInset={insets.top} name={displayName} avatarUrl={avatarUrl} onAvatarPress={handleOpenProfile} />
      <ScrollView
        testID="home-scroll-view"
        // Thanh tab nổi đè lên nội dung → chừa khoảng cuối
        contentContainerStyle={[styles.content, { paddingBottom: tabBarTotalHeight(insets.bottom) + Spacing[6] }]}
        showsVerticalScrollIndicator={false}
      >
        {profile.isError ? <ErrorBanner message={ErrorMessage.profile.loadFailed} /> : null}
        <View style={styles.empty} testID="home-empty-state">
          <ChickScene variant="hungry" width={EMPTY_ILLUSTRATION_WIDTH} />
          <Text style={styles.emptyTitle}>{t('Chưa có dữ liệu')}</Text>
          <Text style={styles.emptyHint}>{t('Các khoản thu chi của bạn sẽ hiện ở đây.')}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safeArea: {
    flex: 1,
    backgroundColor: c.brand.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing.homeGutter,
    paddingTop: Spacing[3],
  },
  empty: {
    flex: 1,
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
    color: c.brand.textOnDarkMuted,
    fontFamily: 'Inter_500Medium',
    fontSize: Typography.size.base,
    lineHeight: Typography.size.base + 6,
    marginTop: Spacing[1],
    textAlign: 'center',
  },
}));

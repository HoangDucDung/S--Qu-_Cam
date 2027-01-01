import React, { useCallback } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { HomeHeader } from '@/components/business/HomeHeader';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FundCardsArt } from '@/components/ui/FundCardsArt';
import { ErrorMessage } from '@/constants/errorMessage';
import { tabBarTotalHeight } from '@/constants/layout';
import { FontFamily, Radius, Spacing, Typography, displayLineHeight } from '@/design/tokens';
import { useProfile } from '@/hooks/business/useProfile';
import { t } from '@/lib/i18n';
import { accountEmailLabel } from '@/lib/format/accountEmail';
import { useAuthStore } from '@/store/auths/authStore';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

/** Danh sách quỹ — hiện mới có trạng thái trống; danh sách và nút tạo quỹ do tính năng quỹ thêm vào. */
export default function HomeScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const profile = useProfile();
  const user = useAuthStore((s) => s.user);

  // Hồ sơ chưa tải xong → tạm lấy từ phiên vừa đăng nhập. Thiếu tên → email → "Khách" (không hiện username: là mã máy)
  const account = profile.data ?? user;
  const displayName = account?.displayName.trim() || accountEmailLabel(account?.email) || t('Khách');
  const avatarUrl = profile.data?.avatarUrl ?? user?.avatarUrl ?? null;

  // `navigate` chỉ chuyển tab, nhấn lặp không xếp chồng màn
  const handleOpenProfile = useCallback(() => router.navigate('/profile'), []);

  return (
    <View style={styles.screen}>
      <HomeHeader topInset={insets.top} name={displayName} avatarUrl={avatarUrl} onAvatarPress={handleOpenProfile} />
      <ScrollView
        testID="home-scroll-view"
        style={styles.sheet}
        // Thanh tab nổi đè lên nội dung → chừa khoảng cuối
        contentContainerStyle={[styles.content, { paddingBottom: tabBarTotalHeight(insets.bottom) + Spacing[6] }]}
        showsVerticalScrollIndicator={false}
      >
        {profile.isError ? <ErrorBanner message={ErrorMessage.profile.loadFailed} /> : null}
        <View style={styles.empty} testID="home-empty-state">
          <FundCardsArt ringColor={colors.brand.background} />
          <Text style={styles.emptyTitle} accessibilityRole="header">
            {t('Tạo quỹ đầu tiên')}
          </Text>
          <Text style={styles.emptyHint}>
            {t('Chuyến đi, đội bóng, gia đình hay lớp học. Cả nhóm cùng biết tiền đi đâu.')}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: {
    flex: 1,
    backgroundColor: c.brand.background,
  },
  // Thân trắng bo góc đè lên đầu màn cam
  sheet: {
    flex: 1,
    marginTop: -30,
    backgroundColor: c.brand.background,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[6],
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
    marginTop: Spacing[6],
    textAlign: 'center',
  },
  emptyHint: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
    marginTop: Spacing[2],
    maxWidth: 300,
    textAlign: 'center',
  },
}));

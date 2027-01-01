import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { ProfileAvatar } from '@/components/business/ProfileAvatar';
import { Button } from '@/components/ui/Button';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { SettingsGroup } from '@/components/ui/SettingsGroup';
import { SettingsRow } from '@/components/ui/SettingsRow';
import { WheelPickerSheet } from '@/components/ui/WheelPickerSheet';
import { ErrorMessage } from '@/constants/errorMessage';
import { tabBarTotalHeight } from '@/constants/layout';
import { legalDocumentTitle } from '@/constants/legalDocuments';
import { FontFamily, Radius, Spacing, Typography, displayLineHeight } from '@/design/tokens';
import { useDeleteAccount } from '@/hooks/auths/useDeleteAccount';
import { useLogout } from '@/hooks/auths/useLogout';
import { useAvatarPicker } from '@/hooks/business/useAvatarPicker';
import { openLegalDocument } from '@/hooks/business/useLegalDocument';
import { useProfile } from '@/hooks/business/useProfile';
import { PROVIDER_NAMES } from '@/lib/errors/resolveSignInError';
import { confirmDestructive, showComingSoon } from '@/lib/feedback';
import { accountEmailLabel } from '@/lib/format/accountEmail';
import { nameInitial } from '@/lib/format/fullName';
import { t } from '@/lib/i18n';
import { LANGUAGES, LANGUAGE_NAMES, useLanguageStore } from '@/store/languageStore';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

const AVATAR_SIZE = 68;
/** Thân trắng đè lên phần cam */
const SHEET_OVERLAP = 30;

/** Màn "Cá nhân": đầu cam (ảnh, tên, email, cách đăng nhập) → Tài khoản → Cài đặt và trợ giúp → Đăng xuất, Xoá tài khoản */
export default function ProfileScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [languageSheetOpen, setLanguageSheetOpen] = useState(false);
  const language = useLanguageStore((s) => s.language);
  const preference = useLanguageStore((s) => s.preference);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const profile = useProfile();
  const data = profile.data;
  const avatarPicker = useAvatarPicker();
  const { logout, isLoggingOut } = useLogout();
  const { deleteAccount, isDeleting } = useDeleteAccount();

  const handleLogout = () => {
    confirmDestructive({
      title: ErrorMessage.profile.logoutTitle,
      message: ErrorMessage.profile.logoutConfirm,
      confirmLabel: t('Đăng xuất'),
      cancelLabel: t('Ở lại'),
      tone: 'neutral',
      art: 'lock',
      onConfirm: () => void logout(),
    });
  };

  // Xoá HẲN tài khoản + toàn bộ lịch sử ở máy chủ — hỏi lại (không khôi phục được)
  const handleDeleteAccount = () => {
    confirmDestructive({
      title: t('Xoá tài khoản'),
      message: ErrorMessage.profile.deleteAccountConfirm,
      confirmLabel: t('Xoá tài khoản'),
      art: 'bin',
      onConfirm: () => void deleteAccount(),
    });
  };

  // Thiếu tên → email → "Khách". Không hiện username: là mã do máy chủ sinh
  const name = data?.displayName.trim() ?? '';
  const email = data ? accountEmailLabel(data.email, data.loginProviders) : null;
  const providers = data?.loginProviders?.map((provider) => PROVIDER_NAMES[provider]) ?? [];

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.header, { paddingTop: insets.top + Spacing[4] }]}>
          <Text style={styles.title} accessibilityRole="header">
            {t('Cá nhân')}
          </Text>
          {data ? (
            <View style={styles.identityRow} testID="profile-identity-card">
              <ProfileAvatar
                size={AVATAR_SIZE}
                avatarUrl={data.avatarUrl}
                fallbackInitial={nameInitial(name || data.email)}
                isUploading={avatarPicker.isUploading}
                onPickPress={avatarPicker.pickAvatar}
              />
              <View style={styles.identity}>
                <Text style={styles.displayName} numberOfLines={2} testID="profile-display-name">
                  {name || email || t('Khách')}
                </Text>
                {name && email ? (
                  <Text style={styles.email} numberOfLines={2}>
                    {email}
                  </Text>
                ) : null}
              </View>
            </View>
          ) : null}
          {providers.length > 0 ? (
            <View style={styles.tags}>
              {providers.map((provider) => (
                <View key={provider} style={styles.tag}>
                  <Text style={styles.tagText}>{t('Đăng nhập bằng {provider}', { provider })}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        <View style={[styles.sheet, { paddingBottom: tabBarTotalHeight(insets.bottom) + Spacing[4] }]}>
          {profile.isError ? <ErrorBanner message={ErrorMessage.profile.loadFailed} /> : null}
          {avatarPicker.errorMessage ? <ErrorBanner message={avatarPicker.errorMessage} /> : null}

          {profile.isLoading ? (
            <ActivityIndicator testID="profile-loading" size="large" color={colors.brand.link} style={styles.loading} />
          ) : !data ? (
            <Button title={t('Thử lại')} accessibilityLabel={t('Thử lại')} onPress={() => profile.refetch()} />
          ) : (
            <>
              <View>
                <Text style={styles.sectionTitle} accessibilityRole="header">
                  {t('Tài khoản')}
                </Text>
                <SettingsGroup>
                  <SettingsRow
                    grouped
                    icon="person-outline"
                    label={t('Hồ sơ cá nhân')}
                    description={t('Họ tên, số điện thoại')}
                    onPress={() => router.push('/profile-info')}
                    testID="profile-info-row"
                  />
                  <SettingsRow
                    grouped
                    icon="wallet-outline"
                    label={t('Tài khoản ngân hàng nhận tiền')}
                    onPress={() => showComingSoon(t('Tài khoản ngân hàng nhận tiền'))}
                  />
                  <SettingsRow
                    grouped
                    icon="list-outline"
                    label={legalDocumentTitle('terms')}
                    onPress={() => openLegalDocument('terms')}
                    testID="profile-legal-terms"
                  />
                  <SettingsRow
                    grouped
                    icon="shield-checkmark-outline"
                    label={legalDocumentTitle('privacy')}
                    onPress={() => openLegalDocument('privacy')}
                    testID="profile-legal-privacy"
                  />
                </SettingsGroup>
              </View>

              <View>
                <Text style={styles.sectionTitle} accessibilityRole="header">
                  {t('Cài đặt và trợ giúp')}
                </Text>
                <SettingsGroup>
                  {/* Lưu trên máy, đổi là áp dụng ngay */}
                  <SettingsRow
                    grouped
                    icon="globe-outline"
                    label={t('Ngôn ngữ')}
                    value={LANGUAGE_NAMES[language]}
                    onPress={() => setLanguageSheetOpen(true)}
                    testID="profile-language"
                  />
                  <SettingsRow
                    grouped
                    icon="notifications-outline"
                    label={t('Cài đặt thông báo')}
                    description={t('Chọn loại thông báo muốn nhận theo từng quỹ')}
                    onPress={() => showComingSoon(t('Cài đặt thông báo'))}
                  />
                  <SettingsRow
                    grouped
                    icon="lock-closed-outline"
                    label={t('Khóa ứng dụng')}
                    description={t('Mở bằng mã PIN, vân tay hoặc khuôn mặt')}
                    onPress={() => showComingSoon(t('Khóa ứng dụng'))}
                  />
                  <SettingsRow
                    grouped
                    icon="help-circle-outline"
                    label={t('Hướng dẫn người mới')}
                    description={t('Chỉ cách tạo quỹ và đợt thu đầu tiên')}
                    onPress={() => showComingSoon(t('Hướng dẫn người mới'))}
                  />
                  <SettingsRow
                    grouped
                    icon="chatbox-ellipses-outline"
                    label={t('Góp ý và báo lỗi')}
                    description={t('Gửi phản hồi ngay trong ứng dụng')}
                    onPress={() => showComingSoon(t('Góp ý và báo lỗi'))}
                  />
                </SettingsGroup>
              </View>

              <SettingsGroup>
                <SettingsRow
                  grouped
                  icon="log-out-outline"
                  label={t('Đăng xuất')}
                  description={t('Chỉ trên máy này')}
                  onPress={handleLogout}
                  busy={isLoggingOut}
                  disabled={isDeleting}
                  testID="profile-logout"
                />
                <SettingsRow
                  grouped
                  danger
                  icon="trash-outline"
                  label={t('Xoá tài khoản')}
                  onPress={handleDeleteAccount}
                  busy={isDeleting}
                  disabled={isLoggingOut}
                  testID="profile-delete-account"
                />
              </SettingsGroup>
            </>
          )}
        </View>
      </ScrollView>

      {/* Tên ngôn ngữ luôn viết bằng chính ngôn ngữ đó */}
      <WheelPickerSheet
        visible={languageSheetOpen}
        title={t('Ngôn ngữ')}
        options={[
          { value: 'system' as const, label: t('Theo thiết bị') },
          ...LANGUAGES.map((option) => ({ value: option, label: LANGUAGE_NAMES[option] })),
        ]}
        value={preference}
        onConfirm={setLanguage}
        onClose={() => setLanguageSheetOpen(false)}
        testID="language-sheet"
      />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: {
    flex: 1,
    backgroundColor: c.brand.background,
  },
  scroll: {
    flex: 1,
    backgroundColor: c.brand.primary,
  },
  content: {
    flexGrow: 1,
  },
  header: {
    paddingHorizontal: Spacing[5],
    paddingBottom: SHEET_OVERLAP + Spacing[6],
  },
  title: {
    color: c.brand.onPrimary,
    fontFamily: FontFamily.display,
    fontSize: Typography.size['2xl'],
    lineHeight: displayLineHeight(Typography.size['2xl']),
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[4],
    marginTop: Spacing[6],
  },
  identity: {
    flex: 1,
    minWidth: 0,
  },
  displayName: {
    color: c.brand.onPrimary,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.xl,
    lineHeight: displayLineHeight(Typography.size.xl),
  },
  email: {
    color: c.brand.onPrimary,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[2],
    marginTop: Spacing[4],
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: Spacing[1],
    borderRadius: Radius.full,
    backgroundColor: c.brand.glass,
  },
  tagText: {
    color: c.brand.onPrimary,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.xs,
    lineHeight: Typography.lineHeight.xs,
  },
  sheet: {
    flexGrow: 1,
    marginTop: -SHEET_OVERLAP,
    paddingTop: Spacing[6],
    paddingHorizontal: Spacing[5],
    gap: 26,
    backgroundColor: c.brand.background,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
  },
  loading: {
    paddingVertical: Spacing[10],
  },
  sectionTitle: {
    color: c.brand.textOnDark,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.md,
    lineHeight: displayLineHeight(Typography.size.md),
  },
}));

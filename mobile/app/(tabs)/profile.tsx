import React, { useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { openLegalDocument } from '@/hooks/business/useLegalDocument';

import { useProfile } from '@/hooks/business/useProfile';
import { useLogout } from '@/hooks/auths/useLogout';
import { useDeleteAccount } from '@/hooks/auths/useDeleteAccount';
import { confirmDestructive } from '@/lib/feedback';
import { useAvatarPicker } from '@/hooks/business/useAvatarPicker';
import { ProfileAvatar } from '@/components/business/ProfileAvatar';
import { Awning } from '@/components/ui/Awning';
import { surfaceCard, glassPill, primaryPill } from '@/theme/controls';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { SettingsRow } from '@/components/ui/SettingsRow';
import { SettingsGroup } from '@/components/ui/SettingsGroup';
import { SettingsExpandRow } from '@/components/ui/SettingsExpandRow';
import { WheelPickerSheet } from '@/components/ui/WheelPickerSheet';
import { ChangePasswordModal } from '@/components/business/ChangePasswordModal';
import { profileNameParts } from '@/lib/format/fullName';
import { ErrorMessage } from '@/constants/errorMessage';
import { tabBarTotalHeight } from '@/constants/layout';
import { Spacing, Typography, FontFamily, displayLineHeight } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { Ionicons } from '@expo/vector-icons';
import { t } from '@/lib/i18n';
import { LANGUAGES, LANGUAGE_NAMES, useLanguageStore } from '@/store/languageStore';
import { GuardedPressable } from '@/components/ui/GuardedPressable';

/** Avatar trong thẻ mái sọc (artifact: 64, bo 18) */
const AVATAR_SIZE = 64;
/** Lề trên màn dưới tai thỏ */
const TOP_GAP = Spacing[3];

/**
 * Màn Hồ sơ: thẻ mái sọc (avatar + tên + email) → "Cài đặt" (Thông tin chung, Ngôn ngữ, Đổi mật khẩu, Điều khoản)
 * → Xoá tài khoản → Đăng xuất. Mỗi nhóm là MỘT thẻ sticker (`SettingsGroup`). Không có nút quay lại (là một tab).
 */
export default function ProfileScreen() {
  const { colors } = useTheme();
  const [languageSheetOpen, setLanguageSheetOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const language = useLanguageStore((s) => s.language);
  const preference = useLanguageStore((s) => s.preference);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const profile = useProfile();
  const data = profile.data;
  const avatarPicker = useAvatarPicker();
  const { logout, isLoggingOut } = useLogout();
  const { deleteAccount, isDeleting } = useDeleteAccount();

  const handleLogout = () => {
    confirmDestructive({
      title: t('Đăng xuất'),
      message: ErrorMessage.profile.logoutConfirm,
      confirmLabel: t('Đăng xuất'),
      onConfirm: () => void logout(),
    });
  };

  // Xoá HẲN tài khoản + toàn bộ lịch sử ở máy chủ — hỏi lại (không khôi phục được)
  const handleDeleteAccount = () => {
    confirmDestructive({
      title: t('Xoá tài khoản'),
      message: ErrorMessage.profile.deleteAccountConfirm,
      confirmLabel: t('Xoá tài khoản'),
      onConfirm: () => void deleteAccount(),
    });
  };

  // Chưa có họ tên → lấy username làm Tên (giống fallback tên ở màn Home)
  const nameParts = profileNameParts(data);
  const initial = (nameParts.firstName ?? '?').charAt(0).toUpperCase();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.body, { paddingBottom: tabBarTotalHeight(insets.bottom) + Spacing[4] }]}
        showsVerticalScrollIndicator={false}
      >
        {profile.isError ? <ErrorBanner message={ErrorMessage.profile.loadFailed} /> : null}

        {profile.isLoading ? (
          <View style={styles.stateBox}>
            <ActivityIndicator testID="profile-loading" size="large" color={colors.brand.primary} />
          </View>
        ) : !data ? (
          <View style={styles.stateBox}>
            <GuardedPressable
              onPress={() => profile.refetch()}
              accessibilityRole="button"
              accessibilityLabel={t('Thử lại')}
              style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
            >
              <Text style={styles.retryText}>{t('Thử lại')}</Text>
            </GuardedPressable>
          </View>
        ) : (
          <>
            {/* Thẻ "quầy" có mái sọc: avatar vuông + tên + email */}
            <View style={styles.identityCard} testID="profile-identity-card">
              <Awning />
              <View style={styles.identityRow}>
                <ProfileAvatar
                  size={AVATAR_SIZE}
                  avatarUrl={data.avatarUrl}
                  fallbackInitial={initial}
                  isUploading={avatarPicker.isUploading}
                  onPickPress={avatarPicker.pickAvatar}
                />
                <View style={styles.identity}>
                  <Text style={styles.displayName} numberOfLines={1} accessibilityRole="header" testID="profile-display-name">
                    {data.displayName?.trim() || data.email || data.username}
                  </Text>
                  {data.displayName?.trim() && data.email ? (
                    <Text style={styles.email} numberOfLines={1}>
                      {data.email}
                    </Text>
                  ) : null}
                </View>
              </View>
            </View>
            {avatarPicker.errorMessage ? <ErrorBanner message={avatarPicker.errorMessage} /> : null}

            <Text style={styles.sectionTitle} accessibilityRole="header">
              {t('Cài đặt')}
            </Text>
            <SettingsGroup>
              {/* Họ, tên, địa chỉ, giới tính, ngày sinh — màn riêng */}
              <SettingsRow
                grouped
                icon="person-outline"
                label={t('Thông tin chung')}
                onPress={() => router.push('/profile-info')}
                testID="profile-info-row"
              />
              {/* Tiếng Việt / English — lưu trên máy, đổi là áp dụng ngay */}
              <SettingsRow
                grouped
                icon="globe-outline"
                label={t('Ngôn ngữ')}
                value={LANGUAGE_NAMES[language]}
                onPress={() => setLanguageSheetOpen(true)}
                testID="profile-language"
              />
              {/* Tài khoản Google chưa có mật khẩu → "Đặt mật khẩu" */}
              <SettingsRow
                grouped
                icon="lock-closed-outline"
                label={data.hasPassword === false ? t('Đặt mật khẩu') : t('Đổi mật khẩu')}
                onPress={() => setPasswordModalOpen(true)}
                testID="profile-change-password"
              />
              {/* đọc lại Chính sách / Điều khoản (mở / thu ra 2 lựa chọn) */}
              <SettingsExpandRow icon="document-text-outline" label={t('Điều khoản & quyền riêng tư')} testID="profile-legal-row">
                <SettingsRow
                  grouped
                  icon="shield-checkmark-outline"
                  label={t('Chính sách bảo vệ dữ liệu cá nhân')}
                  onPress={() => openLegalDocument('privacy')}
                  testID="profile-legal-privacy"
                />
                <SettingsRow
                  grouped
                  icon="reader-outline"
                  label={t('Điều khoản dịch vụ')}
                  onPress={() => openLegalDocument('terms')}
                  testID="profile-legal-terms"
                />
              </SettingsExpandRow>
            </SettingsGroup>

            {/* Xoá tài khoản — ngay trên Đăng xuất, hỏi lại; xoá hẳn dữ liệu ở máy chủ */}
            <GuardedPressable
              onPress={handleDeleteAccount}
              busy={isDeleting}
              disabled={isLoggingOut}
              style={({ pressed }) => [styles.deleteAccountButton, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={t('Xoá tài khoản')}
              testID="profile-delete-account"
            >
              {isDeleting ? (
                <ActivityIndicator color={colors.error} />
              ) : (
                <>
                  <Ionicons name="trash-outline" size={Spacing.profileIconSize} color={colors.error} />
                  <Text style={styles.logoutText}>{t('Xoá tài khoản')}</Text>
                </>
              )}
            </GuardedPressable>

            {/* Đăng xuất — cuối trang, hỏi lại trước khi thoát */}
            <GuardedPressable
              onPress={handleLogout}
              busy={isLoggingOut}
              disabled={isDeleting}
              style={({ pressed }) => [styles.logoutButton, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={t('Đăng xuất')}
              testID="profile-logout"
            >
              {isLoggingOut ? (
                <ActivityIndicator color={colors.error} />
              ) : (
                <>
                  <Ionicons name="log-out-outline" size={Spacing.profileIconSize} color={colors.error} />
                  <Text style={styles.logoutText}>{t('Đăng xuất')}</Text>
                </>
              )}
            </GuardedPressable>
          </>
        )}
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

      {/* Đổi / đặt mật khẩu: popup form giữa màn ngay trên Hồ sơ, đổi xong báo thành công trong popup */}
      <ChangePasswordModal
        visible={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        hasPassword={profile.data?.hasPassword !== false}
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safeArea: {
    flex: 1,
    backgroundColor: c.brand.background,
  },
  scroll: {
    flex: 1,
  },
  body: {
    paddingHorizontal: Spacing.homeGutter,
    paddingTop: TOP_GAP,
  },
  stateBox: {
    paddingVertical: Spacing[10],
    alignItems: 'center',
  },
  retryButton: {
    ...primaryPill(c),
    paddingHorizontal: Spacing[6],
    paddingVertical: Spacing[3],
  },
  retryText: {
    color: c.brand.onPrimary,
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.base,
  },
  pressed: {
    opacity: 0.8,
  },
  identityCard: {
    ...surfaceCard(c),
    overflow: 'hidden',
    padding: 0,
  },
  // artifact: padding 20/16/14, avatar ↔ chữ 14
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3] + 2,
    paddingTop: Spacing[5],
    paddingHorizontal: Spacing[4],
    paddingBottom: Spacing[3] + 2,
  },
  identity: {
    flex: 1,
    minWidth: 0,
  },
  displayName: {
    color: c.brand.textOnDark,
    fontFamily: FontFamily.display,
    fontSize: 24,
    lineHeight: displayLineHeight(24),
  },
  email: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'Inter_500Medium',
    fontSize: Typography.size.sm,
  },
  sectionTitle: {
    color: c.brand.textOnDark,
    fontFamily: FontFamily.display,
    fontSize: 18,
    marginTop: Spacing[4],
    marginBottom: Spacing[1] + 2,
  },
  // Xoá tài khoản: cùng kiểu nút Đăng xuất, đứng trên nó
  deleteAccountButton: {
    ...glassPill(c),
    marginTop: Spacing[5],
    minHeight: Spacing.minTouchTarget + 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
  },
  logoutButton: {
    ...glassPill(c),
    marginTop: Spacing[3],
    minHeight: Spacing.minTouchTarget + 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
  },
  logoutText: {
    color: c.error,
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.base,
  },
}));

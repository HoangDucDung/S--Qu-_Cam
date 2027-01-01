import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { useProfile } from '@/hooks/business/useProfile';
import { useUpdateProfileInfo } from '@/hooks/business/useUpdateProfileInfo';
import { ProfileHeader } from '@/components/business/ProfileHeader';
import { ProfileInfoCard } from '@/components/business/ProfileInfoCard';
import { EditProfileInfoModal, type ProfileInfoField } from '@/components/business/EditProfileInfoModal';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { ScreenBackground } from '@/components/ui/ScreenBackground';
import { accountEmailLabel } from '@/lib/format/accountEmail';
import { formatPhoneNumber } from '@/lib/format/phoneNumber';
import { resolveErrorMessage } from '@/lib/errors/resolveErrorMessage';
import { ErrorMessage } from '@/constants/errorMessage';
import { topSpacing } from '@/hooks/useTopInset';
import { Spacing } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { t } from '@/lib/i18n';
import type { UpdateProfileInfoInput } from '@/types/business/UpdateProfileInfoInput';

/**
 * Hồ sơ → Cài đặt → "Thông tin chung": Email (đầu tiên, KHOÁ — lấy từ Google / Apple, không đổi ở app) +
 * Họ và tên (một ô) + Số điện thoại — bấm thẻ nào mở popup sửa
 * RIÊNG trường đó. Không còn Địa chỉ (Trang chủ lấy theo vị trí thực), Giới tính, Ngày sinh (DB không có cột).
 */
export default function ProfileInfoScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const bodyPaddingTop = topSpacing(Spacing.profilePaddingTop, insets.top, Spacing[4]) - insets.top;
  const profile = useProfile();
  const data = profile.data;
  const update = useUpdateProfileInfo();
  const [editing, setEditing] = useState<ProfileInfoField | null>(null);

  const fullName = data?.displayName.trim() ?? '';

  const openEditor = (field: ProfileInfoField) => {
    update.reset(); // Không mang lỗi của lần lưu trước vào lần mở mới
    setEditing(field);
  };

  const handleSave = (value: UpdateProfileInfoInput) => {
    update.mutate(value, { onSuccess: () => setEditing(null) });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenBackground />
      <ScrollView contentContainerStyle={[styles.body, { paddingTop: bodyPaddingTop }]} showsVerticalScrollIndicator={false}>
        <ProfileHeader title={t('Thông tin chung')} onBack={() => router.back()} />

        {profile.isError ? <ErrorBanner message={ErrorMessage.profile.loadFailed} /> : null}

        {!data ? (
          profile.isLoading ? (
            <ActivityIndicator testID="profile-info-loading" size="large" color={colors.brand.link} />
          ) : null
        ) : (
          <View style={styles.cards}>
            <ProfileInfoCard
              label={t('Email')}
              icon="mail-outline"
              value={accountEmailLabel(data.email, data.loginProviders)}
              locked
              style={styles.card}
            />
            <ProfileInfoCard
              label={t('Họ và tên')}
              icon="person-outline"
              value={fullName || null}
              onPress={() => openEditor('fullName')}
              accessibilityLabel={t('Sửa họ và tên')}
              style={styles.card}
            />
            <ProfileInfoCard
              label={t('Số điện thoại')}
              icon="call-outline"
              value={formatPhoneNumber(data.phoneNumber)}
              onPress={() => openEditor('phoneNumber')}
              accessibilityLabel={t('Sửa số điện thoại')}
              style={styles.card}
            />
          </View>
        )}
      </ScrollView>

      <EditProfileInfoModal
        visible={editing !== null}
        field={editing ?? 'fullName'}
        initialFullName={fullName}
        initialPhoneNumber={data?.phoneNumber ?? null}
        isSaving={update.isPending}
        errorMessage={update.isError ? resolveErrorMessage(update.error) : null}
        onCancel={() => setEditing(null)}
        onSubmit={handleSave}
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safeArea: {
    flex: 1,
    backgroundColor: c.brand.background,
  },
  body: {
    paddingHorizontal: Spacing.profileGutter,
    paddingBottom: Spacing[10],
    gap: Spacing[5],
  },
  cards: {
    gap: Spacing.profileCardGap,
  },
  // minHeight thay vì height — chữ phóng to (trợ năng) không bị cắt
  card: {
    minHeight: Spacing.profileNameCardHeight,
  },
}));

import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { PillTextField } from '@/components/ui/PillTextField';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Popup } from '@/components/ui/Popup';
import { NAME_PART_MAX_LENGTH } from '@/lib/format/fullName';
import { formatPhoneNumber, PHONE_INPUT_MAX_LENGTH } from '@/lib/format/phoneNumber';
import { validateProfileInfo, type ProfileInfoErrors } from '@/lib/format/profileInfo';
import type { UpdateProfileInfoInput } from '@/types/business/UpdateProfileInfoInput';
import { Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { t } from '@/lib/i18n';

/** Ô đang sửa — thẻ người dùng vừa bấm */
export type ProfileInfoField = 'fullName' | 'phoneNumber';

interface EditProfileInfoModalProps {
  visible: boolean;
  /** Họ tên / số điện thoại hiện tại — ô đang sửa điền sẵn, ô kia gửi kèm nguyên giá trị cũ */
  initialFullName: string;
  initialPhoneNumber: string | null;
  /** Chỉ hiện ô này (bấm thẻ nào sửa thẻ đó) */
  field: ProfileInfoField;
  isSaving: boolean;
  /** Lỗi từ máy chủ */
  errorMessage?: string | null;
  onCancel: () => void;
  /** Giá trị đã kiểm tra + chuẩn hoá (họ tên gọn khoảng trắng, số `0xxxxxxxxx` hoặc null) */
  onSubmit: (value: UpdateProfileInfoInput) => void;
}

/**
 * Popup "Thông tin chung" của Hồ sơ (popup chung `Popup`) — MỘT ô theo thẻ vừa bấm: Họ và tên, hoặc Số điện thoại (để trống là xoá số).
 * API lưu cả hai trường nên ô không sửa được gửi kèm giá trị hiện tại.
 * State cục bộ + validator thuần `validateProfileInfo` — dự án chưa cài React Hook Form / Zod.
 * Ô nhập theo chuẩn popup (giống `ChangePasswordModal`): nhãn trên + `PillTextField` cao `pillFieldHeight`.
 */
export function EditProfileInfoModal({
  visible,
  initialFullName,
  initialPhoneNumber,
  field,
  isSaving,
  errorMessage,
  onCancel,
  onSubmit,
}: EditProfileInfoModalProps) {
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [errors, setErrors] = useState<ProfileInfoErrors>({});
  const styles = useStyles();

  // Mỗi lần mở: điền lại giá trị hiện tại, xoá lỗi cũ
  useEffect(() => {
    if (visible) {
      setFullName(initialFullName);
      setPhoneNumber(formatPhoneNumber(initialPhoneNumber) ?? '');
      setErrors({});
    }
  }, [visible, initialFullName, initialPhoneNumber]);

  const handleSave = () => {
    const result = validateProfileInfo({ fullName, phoneNumber });
    setErrors(result.errors ?? {});
    if (result.value) onSubmit(result.value);
  };

  return (
    <Popup
      visible={visible}
      onClose={onCancel}
      title={field === 'fullName' ? t('Sửa họ và tên') : t('Sửa số điện thoại')}
      actions={[
        { label: t('Hủy'), onPress: onCancel },
        { label: isSaving ? t('Đang lưu…') : t('Lưu'), accessibilityLabel: t('Lưu'), onPress: handleSave, busy: isSaving },
      ]}
    >
      {errorMessage ? <ErrorBanner message={errorMessage} /> : null}

      {field === 'fullName' ? (
        <View style={styles.group}>
          <Text style={styles.label}>{t('Họ và tên')}</Text>
          <PillTextField
            value={fullName}
            onChangeText={setFullName}
            placeholder={t('Nhập họ và tên')}
            accessibilityLabel={t('Họ và tên')}
            error={errors.fullName}
            maxLength={NAME_PART_MAX_LENGTH}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleSave}
          />
        </View>
      ) : (
        <View style={styles.group}>
          <Text style={styles.label}>{t('Số điện thoại')}</Text>
          <PillTextField
            value={phoneNumber}
            // Chỉ nhận số và ký tự trình bày (+ khoảng trắng . - ( )) — chữ cái bị bỏ ngay khi gõ / dán
            onChangeText={(text) => setPhoneNumber(text.replace(/[^\d+\s.\-()]/g, ''))}
            placeholder={t('VD: 0912 345 678')}
            accessibilityLabel={t('Số điện thoại')}
            error={errors.phoneNumber}
            maxLength={PHONE_INPUT_MAX_LENGTH}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleSave}
          />
        </View>
      )}
    </Popup>
  );
}

const useStyles = makeStyles((c) => ({
  group: {
    gap: Spacing[2],
  },
  label: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.size.sm,
  },
}));

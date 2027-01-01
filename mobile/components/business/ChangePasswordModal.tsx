import React, { useState } from 'react';
import { Text, View } from 'react-native';

import { useChangePassword } from '@/hooks/auths/useChangePassword';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { PillTextField } from '@/components/ui/PillTextField';
import { Popup } from '@/components/ui/Popup';
import {
  EMPTY_CHANGE_PASSWORD_ERRORS,
  hasChangePasswordErrors,
  validateChangePassword,
  type ChangePasswordValues,
} from '@/lib/format/changePasswordForm';
import { hasErrorCode, resolveErrorMessage } from '@/lib/errors/resolveErrorMessage';
import { ErrorCode } from '@/constants/errorCode';
import { ErrorMessage } from '@/constants/errorMessage';
import { Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { t } from '@/lib/i18n';
import { PASSWORD_MAX_LENGTH } from '@/constants/fieldLimits';

type Field = keyof ChangePasswordValues;

const EMPTY_VALUES: ChangePasswordValues = { current: '', next: '', confirm: '' };
const HIDDEN: Record<keyof ChangePasswordValues, boolean> = { current: false, next: false, confirm: false };

interface ChangePasswordModalProps {
  visible: boolean;
  onClose: () => void;
  /** Tài khoản Google chưa có mật khẩu (`false`) → "Đặt mật khẩu", không hỏi mật khẩu hiện tại */
  hasPassword: boolean;
}

/**
 * Hồ sơ → Cài đặt → "Đổi mật khẩu": popup chung `Popup` gồm mật khẩu hiện tại +
 * mật khẩu mới + nhập lại, nút Hủy / Đổi mật khẩu. Đổi xong: CHÍNH popup chuyển sang thông báo thành công (nút "Xong"),
 * vẫn giữ phiên đăng nhập. Đóng popup → xoá dữ liệu đã nhập.
 */
export function ChangePasswordModal({ visible, onClose, hasPassword }: ChangePasswordModalProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const mutation = useChangePassword();
  const [values, setValues] = useState<ChangePasswordValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState(EMPTY_CHANGE_PASSWORD_ERRORS);
  /** Ô nào đang hiện mật khẩu — mỗi ô một nút mắt riêng */
  const [reveal, setReveal] = useState<Record<keyof ChangePasswordValues, boolean>>(HIDDEN);
  /** Đổi thành công → hiện thông báo thay cho form */
  const [done, setDone] = useState(false);
  /** Loại tài khoản lúc đổi — hồ sơ làm mới sau khi đặt mật khẩu lần đầu làm `hasPassword` thành true */
  const [wasSet, setWasSet] = useState(false);

  const title = hasPassword ? t('Đổi mật khẩu') : t('Đặt mật khẩu');

  const close = () => {
    setValues(EMPTY_VALUES);
    setErrors(EMPTY_CHANGE_PASSWORD_ERRORS);
    setReveal(HIDDEN);
    setDone(false);
    mutation.reset();
    onClose();
  };

  const change = (field: Field) => (text: string) => {
    setValues((v) => ({ ...v, [field]: text }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: '' }));
  };

  const submit = () => {
    const next = validateChangePassword(values, hasPassword);
    setErrors(next);
    if (hasChangePasswordErrors(next)) return;
    mutation.mutate(
      { currentPassword: hasPassword ? values.current : null, newPassword: values.next },
      {
        onSuccess: () => {
          setWasSet(!hasPassword);
          setValues(EMPTY_VALUES);
          setDone(true);
        },
        onError: (error) => {
          // Sai mật khẩu hiện tại → báo ngay dưới ô đó
          if (hasErrorCode(error, ErrorCode.auth.currentPasswordIncorrect)) {
            setErrors((e) => ({ ...e, current: ErrorMessage.auth.currentPasswordIncorrect }));
          }
        },
      }
    );
  };

  const formError =
    mutation.error && !hasErrorCode(mutation.error, ErrorCode.auth.currentPasswordIncorrect)
      ? resolveErrorMessage(mutation.error)
      : null;

  const eye = (field: keyof ChangePasswordValues) => ({
    name: reveal[field] ? ('eye-off-outline' as const) : ('eye-outline' as const),
    color: colors.brand.textOnDarkMuted,
    onPress: () => setReveal((prev) => ({ ...prev, [field]: !prev[field] })),
    accessibilityLabel: reveal[field] ? t('Ẩn mật khẩu') : t('Hiện mật khẩu'),
  });

  if (done) {
    return (
      <Popup
        visible={visible}
        onClose={close}
        dismissOnBackdrop
        icon="checkmark"
        title={wasSet ? t('Đặt mật khẩu thành công') : t('Đổi mật khẩu thành công')}
        message={wasSet ? ErrorMessage.changePassword.setSuccess : ErrorMessage.changePassword.successDetail}
        actions={[{ label: t('Xong'), onPress: close, testID: 'change-password-done' }]}
        testID="change-password-success"
      />
    );
  }

  return (
    <Popup
      visible={visible}
      onClose={close}
      title={title}
      message={hasPassword ? undefined : ErrorMessage.changePassword.googleHint}
      scrollable
      actions={[
        { label: t('Hủy'), onPress: close, testID: 'change-password-cancel' },
        { label: title, onPress: submit, busy: mutation.isPending, testID: 'change-password-submit' },
      ]}
      testID="change-password-modal"
    >
      {formError ? <ErrorBanner message={formError} /> : null}

      {hasPassword ? (
        <View style={styles.group}>
          <Text style={styles.label}>{t('Mật khẩu hiện tại')}</Text>
          <PillTextField
            value={values.current}
            onChangeText={change('current')}
            placeholder={t('Nhập mật khẩu hiện tại')}
            accessibilityLabel={t('Mật khẩu hiện tại')}
            error={errors.current}
            secureTextEntry={!reveal.current}
            maxLength={PASSWORD_MAX_LENGTH}
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            trailingIcon={eye('current')}
          />
        </View>
      ) : null}

      <View style={styles.group}>
        <Text style={styles.label}>{t('Mật khẩu mới')}</Text>
        <PillTextField
          value={values.next}
          onChangeText={change('next')}
          placeholder={t('Nhập mật khẩu mới')}
          accessibilityLabel={t('Mật khẩu mới')}
          error={errors.next}
          secureTextEntry={!reveal.next}
          maxLength={PASSWORD_MAX_LENGTH}
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          trailingIcon={eye('next')}
        />
        {!errors.next ? <Text style={styles.rules}>{ErrorMessage.changePassword.rules}</Text> : null}
      </View>

      <View style={styles.group}>
        <Text style={styles.label}>{t('Nhập lại mật khẩu mới')}</Text>
        <PillTextField
          value={values.confirm}
          onChangeText={change('confirm')}
          placeholder={t('Nhập lại mật khẩu mới')}
          accessibilityLabel={t('Nhập lại mật khẩu mới')}
          error={errors.confirm}
          secureTextEntry={!reveal.confirm}
          maxLength={PASSWORD_MAX_LENGTH}
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          trailingIcon={eye('confirm')}
        />
      </View>
    </Popup>
  );
}

const useStyles = makeStyles((c) => ({
  group: {
    gap: Spacing[2],
  },
  label: {
    color: c.brand.textOnDark,
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.sm,
  },
  rules: {
    paddingHorizontal: Spacing[4],
    color: c.brand.textOnDarkMuted,
    fontFamily: 'Inter_500Medium',
    fontSize: Typography.size.xs,
  },
}));

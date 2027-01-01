import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Input } from '@/components/ui/Input';
import { ErrorMessage } from '@/constants/errorMessage';
import { FULL_NAME_MAX_LENGTH } from '@/constants/fieldLimits';
import { FontFamily, Radius, Spacing, Typography, displayLineHeight } from '@/design/tokens';
import { useConfirmAccount } from '@/hooks/auths/useConfirmAccount';
import { openLegalDocument } from '@/hooks/business/useLegalDocument';
import { PROVIDER_NAMES } from '@/lib/errors/resolveSignInError';
import { accountEmailLabel } from '@/lib/format/accountEmail';
import { t } from '@/lib/i18n';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

const BACK_SIZE = 46;
/** Thân trắng đè lên phần cam */
const SHEET_OVERLAP = 30;

/** Bước xác nhận khi tài khoản Google / Apple chưa có ở Sổ Quỹ: tên hiển thị + điều khoản rồi mới tạo */
export default function ConfirmAccountScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const form = useConfirmAccount();
  const { pending, isSubmitting, error, fieldErrors } = form;

  if (!pending) return <Redirect href="/auth/login" />;

  const { provider } = pending.credential;
  const email = accountEmailLabel(pending.email, [provider]);

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        bounces={false}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.header, { paddingTop: insets.top + Spacing[2] }]}>
          <View style={styles.headerRow}>
            <Pressable
              onPress={form.cancel}
              disabled={isSubmitting}
              accessibilityRole="button"
              accessibilityLabel={t('Quay lại')}
              style={({ pressed }) => [styles.back, pressed && styles.pressed]}
            >
              <Ionicons name="chevron-back" size={22} color={colors.brand.textOnDark} />
            </Pressable>
            <Text style={styles.title} accessibilityRole="header">
              {t('Tạo tài khoản mới')}
            </Text>
          </View>
          <Text style={styles.provider}>{t('Đang dùng {provider}', { provider: PROVIDER_NAMES[provider] })}</Text>
          {email ? <Text style={styles.email}>{email}</Text> : null}
        </View>

        <View style={styles.sheet}>
          <View style={styles.note}>
            <Ionicons name="information-circle-outline" size={22} color={colors.brand.link} />
            <View style={styles.noteBody}>
              <Text style={styles.noteText}>
                {t('Chưa có tài khoản nào dùng cách đăng nhập này. Nếu bạn từng dùng Sổ Quỹ, hãy chọn lại cách cũ để thấy các quỹ của mình.')}
              </Text>
              <LinkButton label={t('Chọn cách đăng nhập khác')} onPress={form.cancel} disabled={isSubmitting} />
            </View>
          </View>

          <Input
            label={t('Tên hiển thị')}
            accessibilityLabel={t('Tên hiển thị')}
            value={form.fullName}
            onChangeText={form.setFullName}
            placeholder={t('Tên mọi người hay gọi bạn')}
            hint={t('Mọi người trong quỹ sẽ thấy tên này.')}
            error={fieldErrors.fullName}
            maxLength={FULL_NAME_MAX_LENGTH}
            showCounter
            autoComplete="name"
            textContentType="name"
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
            editable={!isSubmitting}
            containerStyle={styles.field}
          />

          <View>
            <Checkbox
              checked={form.acceptedTerms}
              onChange={form.setAcceptedTerms}
              label={t('Tôi đồng ý với điều khoản sử dụng và chính sách quyền riêng tư')}
              error={fieldErrors.acceptedTerms}
              disabled={isSubmitting}
            />
            <View style={styles.links}>
              <LinkButton label={t('Đọc điều khoản')} onPress={() => openLegalDocument('terms')} />
              <LinkButton label={t('Đọc chính sách')} onPress={() => openLegalDocument('privacy')} />
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, Spacing[5]) }]}>
        <ErrorBanner
          title={ErrorMessage.confirmAccount.titleFailed}
          message={form.termsChanged ? ErrorMessage.confirmAccount.termsChanged : error?.message ?? ''}
          icon={error?.isNetwork ? 'cloud-offline-outline' : undefined}
        />
        <Button
          title={error ? t('Thử lại') : t('Tạo tài khoản')}
          accessibilityLabel={error ? t('Thử lại') : t('Tạo tài khoản')}
          onPress={form.submit}
          isLoading={isSubmitting}
          loadingTitle={t('Đang tạo tài khoản')}
          iconRight={error ? undefined : <Ionicons name="arrow-forward" size={20} color={colors.brand.onPrimary} />}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

function LinkButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <Text style={styles.linkText}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  screen: {
    flex: 1,
    backgroundColor: c.brand.background,
  },
  // Cam phía sau → kéo quá đỉnh không lộ nền trắng; thân trắng giãn hết phần còn lại
  scroll: {
    flex: 1,
    backgroundColor: c.brand.primary,
  },
  content: {
    flexGrow: 1,
  },
  header: {
    paddingHorizontal: Spacing[5],
    paddingBottom: SHEET_OVERLAP + Spacing[5],
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    marginBottom: Spacing[4],
  },
  back: {
    width: BACK_SIZE,
    height: BACK_SIZE,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.brand.surface,
  },
  title: {
    flex: 1,
    color: c.brand.onPrimary,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.md,
    lineHeight: displayLineHeight(Typography.size.md),
  },
  provider: {
    color: c.brand.onPrimary,
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
  },
  email: {
    color: c.brand.onPrimary,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
  },
  sheet: {
    flexGrow: 1,
    marginTop: -SHEET_OVERLAP,
    paddingTop: Spacing[6],
    paddingHorizontal: Spacing[5],
    paddingBottom: Spacing[5],
    gap: Spacing[5],
    backgroundColor: c.brand.background,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
  },
  note: {
    flexDirection: 'row',
    gap: Spacing[3],
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[4],
    paddingBottom: Spacing[1],
    borderRadius: Radius.xl,
    backgroundColor: c.brand.surfaceMuted,
  },
  noteBody: {
    flex: 1,
  },
  noteText: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
  },
  field: {
    marginBottom: 0,
  },
  links: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing[5],
    // Thẳng với câu của ô đánh dấu: ô 24 + khoảng cách 12
    paddingLeft: 24 + Spacing[3],
  },
  link: {
    alignSelf: 'flex-start',
    minHeight: Spacing.minTouchTarget,
    justifyContent: 'center',
  },
  linkText: {
    color: c.brand.link,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.icon,
    textDecorationLine: 'underline',
  },
  footer: {
    gap: Spacing[3],
    paddingTop: Spacing[3],
    paddingHorizontal: Spacing[5],
    backgroundColor: c.brand.background,
    borderTopWidth: 1,
    borderTopColor: c.brand.line,
  },
  pressed: {
    opacity: 0.7,
  },
}));

import React from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChickScene } from '@/components/ui/ChickScene';
import { LegalDocumentSheet } from '@/components/business/LegalDocumentSheet';
import { GuardedPressable } from '@/components/ui/GuardedPressable';
import { SettingsGroup } from '@/components/ui/SettingsGroup';
import { SettingsRow } from '@/components/ui/SettingsRow';
import { legalDocumentTitle } from '@/constants/legalDocuments';
import { openLegalDocument } from '@/hooks/business/useLegalDocument';
import { useLegalConsent } from '@/hooks/business/useLegalConsent';
import { useLogout } from '@/hooks/auths/useLogout';
import { runWithToast } from '@/lib/feedback';
import { t, useLanguage } from '@/lib/i18n';
import { FontFamily, Spacing, Typography, displayLineHeight } from '@/design/tokens';
import { glassPill, primaryPill } from '@/theme/controls';
import { makeStyles } from '@/theme/makeStyles';

const CHICK_WIDTH = 150;
const TITLE_SIZE = 26;

/**
 * Cổng đồng ý văn bản pháp lý: khi người đăng nhập chưa đồng ý phiên bản hiện hành, che TOÀN BỘ app bằng Modal
 * không đóng được (nút quay lại Android bị bỏ qua) — chỉ Đồng ý hoặc Đăng xuất. Đọc văn bản: bảng trượt chung
 * `LegalDocumentSheet` (Modal gắn SAU cổng nên nổi lên trên). Gắn MỘT lần ở `app/_layout.tsx`.
 */
export function LegalConsentGate() {
  useLanguage();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { needsConsent, accept } = useLegalConsent();
  const { logout, isLoggingOut } = useLogout();

  if (!needsConsent) return null;

  return (
    <Modal visible animationType="fade" statusBarTranslucent onRequestClose={() => undefined}>
      <View
        style={[styles.root, { paddingTop: insets.top + Spacing[2], paddingBottom: insets.bottom + Spacing[3] }]}
        testID="legal-consent-gate"
      >
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.chick}>
              <ChickScene variant="ride" width={CHICK_WIDTH} blob={false} testID="legal-consent-chick" />
            </View>
            <Text style={styles.title} accessibilityRole="header">
              {t('Điều khoản đã cập nhật')}
            </Text>
            <Text style={styles.message}>
              {t('Để tiếp tục dùng Sổ Quỹ, bạn hãy xem và đồng ý với Điều khoản dịch vụ và Chính sách bảo vệ dữ liệu cá nhân.')}
            </Text>
            <SettingsGroup>
              <SettingsRow
                grouped
                icon="shield-checkmark-outline"
                label={legalDocumentTitle('privacy')}
                onPress={() => openLegalDocument('privacy')}
                testID="legal-consent-open-privacy"
              />
              <SettingsRow
                grouped
                icon="reader-outline"
                label={legalDocumentTitle('terms')}
                onPress={() => openLegalDocument('terms')}
                testID="legal-consent-open-terms"
              />
            </SettingsGroup>
          </ScrollView>
          <View style={styles.actions}>
            <GuardedPressable
              onPress={() => runWithToast(accept)}
              accessibilityRole="button"
              accessibilityLabel={t('Đồng ý')}
              style={styles.primaryButton}
              testID="legal-consent-accept"
            >
              <Text style={styles.primaryLabel}>{t('Đồng ý')}</Text>
            </GuardedPressable>
            <GuardedPressable
              onPress={logout}
              busy={isLoggingOut}
              accessibilityRole="button"
              accessibilityLabel={t('Đăng xuất')}
              style={styles.secondaryButton}
              testID="legal-consent-logout"
            >
              <Text style={styles.secondaryLabel}>{t('Đăng xuất')}</Text>
            </GuardedPressable>
          </View>
      </View>
      <LegalDocumentSheet insideConsentGate />
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  root: {
    flex: 1,
    backgroundColor: c.brand.background,
  },
  content: {
    paddingHorizontal: Spacing[5],
    gap: Spacing[4],
    paddingBottom: Spacing[4],
  },
  chick: {
    alignItems: 'center',
    marginTop: Spacing[4],
  },
  title: {
    color: c.brand.primary,
    fontFamily: FontFamily.display,
    fontSize: TITLE_SIZE,
    lineHeight: displayLineHeight(TITLE_SIZE),
    textAlign: 'center',
  },
  message: {
    color: c.brand.textOnDark,
    fontFamily: 'Inter_500Medium',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm + 4,
    textAlign: 'center',
  },
  actions: {
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[3],
    gap: Spacing[3],
  },
  primaryButton: {
    ...primaryPill(c),
    minHeight: Spacing.buttonHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: {
    color: c.brand.onPrimary,
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.md,
  },
  secondaryButton: {
    ...glassPill(c),
    minHeight: Spacing.buttonHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryLabel: {
    color: c.brand.textOnDark,
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.md,
  },
}));

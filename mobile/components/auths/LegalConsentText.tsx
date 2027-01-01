import React from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';

import { Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import type { LegalDocId } from '@/constants/legalDocuments';
import { openLegalDocument } from '@/hooks/business/useLegalDocument';
import { t } from '@/lib/i18n';

interface LegalConsentTextProps {
  /** Động từ đầu câu — "tiếp tục" (Đăng nhập) / "đăng ký" (Đăng ký) */
  action: string;
  style?: StyleProp<TextStyle>;
}

/**
 * Dòng đồng ý dưới form Đăng nhập / Đăng ký: "Bằng việc …, bạn đồng ý với Điều khoản dịch vụ và
 * Chính sách bảo vệ dữ liệu cá nhân của Sổ Quỹ." — 2 liên kết mở trang web văn bản trong bảng trượt (`LegalDocumentSheet`).
 * (Đăng nhập Google cũng tạo tài khoản mới nên màn Đăng nhập cũng cần dòng này.)
 */
export function LegalConsentText({ action, style }: LegalConsentTextProps) {
  const styles = useStyles();
  const open = (doc: LegalDocId) => () => openLegalDocument(doc);
  return (
    <Text style={[styles.text, style]}>
      {t('Bằng việc {action}, bạn đồng ý với', { action })}{' '}
      <Text
        style={styles.link}
        onPress={open('terms')}
        accessibilityRole="link"
        accessibilityLabel={t('Điều khoản dịch vụ')}
        suppressHighlighting={false}
      >
        {t('Điều khoản dịch vụ')}
      </Text>{' '}
      {t('và')}{' '}
      <Text
        style={styles.link}
        onPress={open('privacy')}
        accessibilityRole="link"
        accessibilityLabel={t('Chính sách bảo vệ dữ liệu cá nhân')}
        suppressHighlighting={false}
      >
        {t('Chính sách bảo vệ dữ liệu cá nhân')}
      </Text>{' '}
      {t('của Sổ Quỹ.')}
    </Text>
  );
}

const useStyles = makeStyles((c) => ({
  text: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'Inter_400Regular',
    fontSize: Typography.size.xs,
    lineHeight: Typography.lineHeight.xs + 2,
    textAlign: 'center',
  },
  // Chữ chính + gạch chân (vàng trên thẻ trắng giao diện Sáng không đủ tương phản)
  link: {
    color: c.brand.textOnDark,
    fontFamily: 'Inter_600SemiBold',
    textDecorationLine: 'underline',
  },
}));

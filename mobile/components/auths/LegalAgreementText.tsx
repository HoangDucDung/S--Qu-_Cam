import React from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Spacing, Typography } from '@/design/tokens';
import type { LegalDocId } from '@/constants/legalDocuments';
import { openLegalDocument } from '@/hooks/business/useLegalDocument';
import { t } from '@/lib/i18n';
import { makeStyles } from '@/theme/makeStyles';

/**
 * Dòng đồng ý dưới hai nút ở màn Đăng nhập (FR-006): "Bằng cách tiếp tục bạn đồng ý với Điều khoản sử dụng và Chính sách
 * quyền riêng tư". Hai cụm từ là link mở trang của máy chủ trong bảng trượt (`LegalDocumentSheet`), đọc được khi chưa đăng
 * nhập; đóng bảng là về lại màn Đăng nhập. Bấm tiếp tục = đồng ý — máy chủ ghi phiên bản hiện hành khi tạo tài khoản.
 */
export function LegalAgreementText({ style }: { style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  const link = (doc: LegalDocId, label: string) => (
    <Pressable
      style={styles.linkTarget}
      onPress={() => openLegalDocument(doc)}
      accessibilityRole="link"
      accessibilityLabel={label}
    >
      <Text style={[styles.text, styles.link]}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={style} testID="legal-agreement-text">
      <Text style={styles.text}>{`${t('Bằng cách tiếp tục bạn đồng ý với')} `}</Text>
      <View style={styles.links}>
        {link('terms', t('Điều khoản sử dụng'))}
        <Text style={styles.text}>{` ${t('và')} `}</Text>
        {link('privacy', t('Chính sách quyền riêng tư'))}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  text: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm,
    textAlign: 'center',
  },
  links: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Link là nút riêng, không lồng trong câu: chữ lồng trong `Text` không nới được vùng chạm
  linkTarget: {
    minHeight: Spacing.minTouchTarget,
    justifyContent: 'center',
  },
  link: {
    color: c.brand.link,
    fontFamily: 'BeVietnamPro_600SemiBold',
    textDecorationLine: 'underline',
  },
}));

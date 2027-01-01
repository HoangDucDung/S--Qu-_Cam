import React from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Radius, Spacing, Typography } from '@/design/tokens';
import { PROVIDER_NAMES } from '@/lib/errors/resolveSignInError';
import { t } from '@/lib/i18n';
import { useNewAccountNoticeStore } from '@/store/auths/newAccountNoticeStore';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

/**
 * Khối báo ở trang chủ ngay sau lần đăng nhập vừa tạo tài khoản (FR-010, US2.4): nói rõ đây là tài khoản mới tạo bằng
 * Google / Apple, và cách quay lại tài khoản cũ nếu người dùng từng dùng cách khác. Có nút đóng; không có gì để báo → không vẽ.
 */
export function NewAccountNotice({ style }: { style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const provider = useNewAccountNoticeStore((s) => s.provider);
  const dismiss = useNewAccountNoticeStore((s) => s.dismiss);
  if (!provider) return null;

  const title = t('Đã tạo tài khoản mới bằng {provider}', { provider: PROVIDER_NAMES[provider] });
  const message = t(
    'Nếu bạn từng dùng Sổ Quỹ bằng cách khác, hãy đăng xuất rồi chọn lại cách cũ để thấy các quỹ của mình.'
  );

  return (
    <View style={[styles.box, style]} testID="new-account-notice">
      <View
        style={styles.texts}
        accessible
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        accessibilityLabel={`${title}. ${message}`}
      >
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.text}>{message}</Text>
      </View>
      <Pressable
        onPress={dismiss}
        hitSlop={Spacing[3]}
        accessibilityRole="button"
        accessibilityLabel={t('Đóng thông báo')}
        testID="new-account-notice-close"
      >
        <Ionicons name="close" size={20} color={colors.brand.textOnDarkMuted} />
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  box: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: c.brand.accentSoft,
    borderRadius: Radius.xl,
    paddingHorizontal: Spacing[4],
    paddingVertical: 14,
  },
  texts: {
    flex: 1,
  },
  title: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm + 1,
    color: c.brand.textOnDark,
  },
  text: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm + 1,
    color: c.brand.textOnDark,
  },
}));

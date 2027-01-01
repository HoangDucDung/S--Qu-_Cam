import React, { useRef } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { FontFamily, Radius, Spacing, Typography, displayLineHeight } from '@/design/tokens';
import { useConfirmDialogStore } from '@/store/business/confirmDialogStore';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

/**
 * Bảng xác nhận của app — đặt MỘT lần ở `app/_layout`, sau `<Stack>`. Vẽ yêu cầu đang chờ của `confirmDialogStore`:
 * nút làm tiếp (đỏ, hoặc mực khi `tone: 'neutral'`) rồi nút huỷ. Chạm ra ngoài / kéo xuống / Back = huỷ.
 */
export function ConfirmDialogHost() {
  const styles = useStyles();
  const { colors } = useTheme();
  const request = useConfirmDialogStore((s) => s.request);
  const close = useConfirmDialogStore((s) => s.close);
  // Giữ nội dung trong lúc bảng trượt xuống
  const lastRef = useRef(request);
  if (request) lastRef.current = request;
  const shown = request ?? lastRef.current;
  if (!shown) return null;

  const cancel = () => {
    if (!request) return;
    close();
    request.onCancel?.();
  };
  const confirm = () => {
    if (!request) return;
    // Đóng trước rồi mới chạy: thao tác có thể điều hướng / mở hộp khác
    close();
    request.onConfirm();
  };
  const neutral = shown.tone === 'neutral';

  return (
    <BottomSheet visible={!!request} onClose={cancel} dragAnywhere testID="confirm-dialog">
      <View style={styles.body} key={shown.key}>
        {shown.icon ? (
          <View style={styles.art}>
            <Ionicons name={shown.icon} size={60} color={neutral ? colors.brand.link : colors.error} />
          </View>
        ) : null}
        <Text style={styles.title} accessibilityRole="header">
          {shown.title}
        </Text>
        <Text style={styles.message}>{shown.message}</Text>
        <Button
          title={shown.confirmLabel}
          onPress={confirm}
          variant={neutral ? 'dark' : 'primary'}
          style={neutral ? styles.button : [styles.button, styles.destructive]}
          textStyle={neutral ? undefined : styles.destructiveText}
          testID="confirm-dialog-confirm"
        />
        <Button title={shown.cancelLabel} onPress={cancel} variant="ghost" style={styles.button} testID="confirm-dialog-cancel" />
      </View>
    </BottomSheet>
  );
}

const ART_SIZE = 132;

const useStyles = makeStyles((c) => ({
  body: {
    alignItems: 'center',
    paddingHorizontal: Spacing[1],
  },
  art: {
    width: ART_SIZE,
    height: ART_SIZE,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.brand.accentSoft,
    marginBottom: Spacing[5],
  },
  title: {
    color: c.brand.textOnDark,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.xl,
    lineHeight: displayLineHeight(Typography.size.xl),
    textAlign: 'center',
  },
  message: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
    textAlign: 'center',
    marginTop: Spacing[2],
    marginBottom: Spacing[5],
  },
  button: {
    alignSelf: 'stretch',
    marginBottom: Spacing[2],
  },
  destructive: {
    backgroundColor: c.brand.favorite,
  },
  destructiveText: {
    color: c.brand.onOverlay,
  },
}));

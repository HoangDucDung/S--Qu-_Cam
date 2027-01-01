import React, { useRef } from 'react';
import { Text, View } from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Illustration } from '@/components/ui/Illustration';
import { FontFamily, Radius, Spacing, Typography, displayLineHeight } from '@/design/tokens';
import { useConfirmDialogStore } from '@/store/business/confirmDialogStore';
import { makeStyles } from '@/theme/makeStyles';

/**
 * Bảng xác nhận của app — đặt MỘT lần ở `app/_layout`, sau `<Stack>`. Vẽ yêu cầu đang chờ của `confirmDialogStore`:
 * nút làm tiếp (đỏ; mực khi `tone: 'neutral'`; cam khi `tone: 'info'`) rồi nút huỷ nếu có. Chạm ra ngoài / kéo xuống / Back = huỷ.
 */
export function ConfirmDialogHost() {
  const styles = useStyles();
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
  const destructive = !shown.tone || shown.tone === 'destructive';

  return (
    <BottomSheet visible={!!request} onClose={cancel} dragAnywhere testID="confirm-dialog">
      <View style={styles.body} key={shown.key}>
        {shown.art ? (
          <View
            style={[styles.art, destructive && styles.artDestructive]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Illustration name={shown.art} size={104} />
          </View>
        ) : null}
        <Text style={styles.title} accessibilityRole="header">
          {shown.title}
        </Text>
        <Text style={styles.message}>{shown.message}</Text>
        <Button
          title={shown.confirmLabel}
          onPress={confirm}
          variant={shown.tone === 'neutral' ? 'dark' : 'primary'}
          style={destructive ? [styles.button, styles.destructive] : styles.button}
          textStyle={destructive ? styles.destructiveText : undefined}
          testID="confirm-dialog-confirm"
        />
        {shown.cancelLabel ? (
          <Button
            title={shown.cancelLabel}
            onPress={cancel}
            variant="ghost"
            style={styles.button}
            textStyle={styles.cancelText}
            testID="confirm-dialog-cancel"
          />
        ) : null}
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
    marginBottom: Spacing[3],
  },
  artDestructive: {
    backgroundColor: c.errorBg,
  },
  title: {
    color: c.brand.textOnDark,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.xl,
    lineHeight: displayLineHeight(Typography.size.xl),
    textAlign: 'center',
  },
  message: {
    maxWidth: 310,
    color: c.brand.textOnDark,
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
  cancelText: {
    color: c.brand.textOnDark,
  },
  destructiveText: {
    color: c.brand.onOverlay,
  },
}));

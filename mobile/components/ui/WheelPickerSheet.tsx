import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Spacing, Typography, FontFamily } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { glassPill, primaryPill } from '@/theme/controls';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { WheelPicker, type WheelOption } from '@/components/ui/WheelPicker';
import { t } from '@/lib/i18n';

interface WheelPickerSheetProps<T> {
  visible: boolean;
  title: string;
  options: WheelOption<T>[];
  value: T;
  /** Bấm "Xong" → giá trị đang ở giữa bánh xe */
  onConfirm: (value: T) => void;
  onClose: () => void;
  testID?: string;
}

/**
 * Bảng chọn một giá trị bằng bánh xe cuộn (giá trị luôn ở giữa) + "Huỷ" / "Xong".
 * Dùng cho lựa chọn đơn: giao diện, sắp xếp, giá tối đa…
 */
export function WheelPickerSheet<T>({ visible, title, options, value, onConfirm, onClose, testID }: WheelPickerSheetProps<T>) {
  const styles = useStyles();
  const [draft, setDraft] = useState<T>(value);

  // Mỗi lần mở: bắt đầu từ giá trị hiện tại
  useEffect(() => {
    if (visible) setDraft(value);
  }, [visible, value]);

  return (
    <BottomSheet visible={visible} onClose={onClose} testID={testID}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <WheelPicker options={options} value={draft} onChange={setDraft} accessibilityLabel={title} />
      <View style={styles.actions}>
        <Pressable
          onPress={onClose}
          style={({ pressed }) => [styles.button, styles.cancel, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={t('Huỷ')}
        >
          <Text style={styles.cancelText}>{t('Huỷ')}</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            onClose();
            onConfirm(draft);
          }}
          style={({ pressed }) => [styles.button, styles.done, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={t('Xong')}
        >
          <Text style={styles.doneText}>{t('Xong')}</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

const useStyles = makeStyles((c) => ({
  title: {
    color: c.brand.textOnDark,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.lg,
    textAlign: 'center',
    marginBottom: Spacing[2],
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing[3],
    marginTop: Spacing[3],
  },
  button: {
    flex: 1,
    minHeight: Spacing.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancel: glassPill(c),
  done: primaryPill(c),
  cancelText: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.base,
  },
  doneText: {
    color: c.brand.onPrimary,
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.size.base,
  },
  pressed: {
    opacity: 0.8,
  },
}));

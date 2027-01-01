import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Spacing } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { t } from '@/lib/i18n';
import { PopupView, type PopupViewProps } from '@/components/ui/PopupView';

export interface PopupProps extends PopupViewProps {
  visible: boolean;
  /** Đóng bằng nút Back Android (và bấm ra ngoài khi `dismissOnBackdrop`) */
  onClose: () => void;
  /**
   * Bấm lớp phủ bên ngoài để đóng. Mặc định TẮT — popup form không mất dữ liệu đang nhập vì chạm nhầm;
   * bật cho popup thông báo / hỏi nhanh.
   */
  dismissOnBackdrop?: boolean;
}

/**
 * Popup giữa màn DÙNG CHUNG (B+): Modal mờ dần + lớp phủ tối + thẻ `PopupView` (tiêu đề, mô tả, nội dung, hàng nút
 * `PopupActions`). Tự đẩy lên trên bàn phím khi có ô nhập. Dùng cho form ngắn (đổi mật khẩu, sửa họ tên),
 * hộp thoại hỏi (chấm điểm), bộ chọn nhỏ (giờ) và thông báo kết quả (`icon` + một nút).
 * Danh sách hành động / chọn một giá trị → `ActionSheet` / `WheelPickerSheet` (bảng trượt), KHÔNG dùng popup này.
 */
export function Popup({ visible, onClose, dismissOnBackdrop = false, ...view }: PopupProps) {
  const styles = useStyles();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={dismissOnBackdrop ? onClose : undefined}
          disabled={!dismissOnBackdrop}
          accessibilityRole={dismissOnBackdrop ? 'button' : undefined}
          accessibilityLabel={dismissOnBackdrop ? t('Đóng') : undefined}
          importantForAccessibility={dismissOnBackdrop ? 'auto' : 'no'}
        />
        <KeyboardAvoidingView
          style={styles.center}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          pointerEvents="box-none"
        >
          <PopupView {...view} />
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  backdrop: {
    flex: 1,
    backgroundColor: c.brand.overlay,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.profileGutter,
  },
}));

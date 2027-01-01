import { Alert, Platform, ToastAndroid } from 'react-native';
import { t } from '@/lib/i18n';
import { useAppToastStore } from '@/store/business/appToastStore';

/** Thông báo ngắn không chặn luồng: Toast trên Android, Alert trên iOS (cùng cách useAuth đang dùng) */
export function showToast(message: string, title: string = t('Thông báo')): void {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.LONG);
  } else {
    Alert.alert(title, message);
  }
}

/**
 * Thông báo kiểu app (thẻ sticker B+ nổi trên cùng, tự ẩn — `AppToastHost`), KHÔNG dùng popup hệ thống.
 * Dùng cho xác nhận nhẹ sau thao tác (VD "Đã chuyển … sang Đã đến").
 */
export function showAppToast(message: string, icon?: string): void {
  useAppToastStore.getState().show(message, icon);
}

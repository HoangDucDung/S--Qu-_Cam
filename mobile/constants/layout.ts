/** Hằng số layout dùng chung cho thanh tab nổi + nút giữa */
import { Spacing } from '@/design/tokens';

/** Chiều cao viên thuốc của thanh tab nổi (icon + chữ, Apple HIG "Tab bars") */
export const TAB_BAR_HEIGHT = 64;

/** Đường kính nút hành động ở giữa thanh tab (nằm gọn trong viên thuốc cao TAB_BAR_HEIGHT) */
export const CENTER_BUTTON_SIZE = 48;

/** Khoảng dưới thanh tab: vùng home indicator (iPhone) / thanh điều hướng (Android), tối thiểu Spacing[3] */
export function tabBarBottomPadding(insetsBottom: number): number {
  return Math.max(insetsBottom, Spacing[3]);
}

/**
 * Tổng chiều cao khung thanh tab (khoảng trên + viên thuốc + khoảng dưới). Thanh tab NỔI đè lên nội dung →
 * màn có thanh tab phải chừa khoảng này ở cuối nội dung cuộn để phần cuối không bị che.
 */
export function tabBarTotalHeight(insetsBottom: number): number {
  return Spacing[2] + TAB_BAR_HEIGHT + tabBarBottomPadding(insetsBottom);
}

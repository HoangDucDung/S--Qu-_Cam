import { useContext } from 'react';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

/**
 * Chiều cao vùng thanh trạng thái / tai thỏ / Dynamic Island (`insets.top`).
 * Dùng cho header có NỀN tràn lên mép trên màn (CLAUDE.md — Safe Area): nền phủ cả vùng này,
 * còn chữ/nút đặt dưới nó. Không có SafeAreaProvider (một số test) → 0 thay vì ném lỗi.
 */
export function useTopInset(): number {
  return useContext(SafeAreaInsetsContext)?.top ?? 0;
}

/**
 * Khoảng từ MÉP TRÊN MÀN tới nội dung khi số đo lấy từ Figma (khung 402×874 đã gồm thanh trạng thái):
 * giữ đúng số Figma, nhưng không bao giờ để nội dung lọt vào vùng tai thỏ — tối thiểu `top + minGap`.
 */
export function topSpacing(designTop: number, topInset: number, minGap: number): number {
  return Math.max(designTop, topInset + minGap);
}

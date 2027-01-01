import { Platform, type ViewStyle } from 'react-native';

import type { ThemeColors } from '@/design/palettes';
import { Radius } from '@/design/tokens';

/**
 * Bộ style nút / chip / thẻ dùng chung — phong cách màu cam: mặt phẳng, không viền đậm, không bóng cứng.
 * Nút chính = viên thuốc cam chữ mực; nút phụ = viên thuốc trắng viền mảnh; đang chọn = nền cam nhạt, chữ `brand.link`.
 * Dùng trong `makeStyles`: `button: { ...primaryPill(c), minHeight: Spacing.buttonHeight }`.
 */

/** Độ dày viền mảnh của thẻ / nút phụ */
export const STICKER_BORDER = 1.5;

/** Bóng mềm — CHỈ cho thứ nổi đè lên nội dung (thanh tab, thông báo nổi). Nút và thẻ không có bóng. */
export function stickerShadow(c: ThemeColors): ViewStyle {
  if (Platform.OS !== 'ios') return { elevation: 8 };
  return {
    shadowColor: c.brand.ink,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 17,
  };
}

/** Nút chính: viên thuốc cam */
export function primaryPill(c: ThemeColors): ViewStyle {
  return {
    borderRadius: Radius.full,
    backgroundColor: c.brand.primary,
  };
}

/** Nút phụ / chip chưa chọn: viên thuốc trắng viền mảnh */
export function glassPill(c: ThemeColors): ViewStyle {
  return {
    borderRadius: Radius.full,
    backgroundColor: c.brand.surface,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.border,
  };
}

/** Nút chỉ có icon (quay lại, đóng, bộ lọc…): hình tròn trắng viền nhạt */
export function stickerSquare(c: ThemeColors, size: number): ViewStyle {
  return {
    width: size,
    height: size,
    borderRadius: Radius.full,
    backgroundColor: c.brand.surface,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.line,
  };
}

/** Tên cũ của `stickerSquare` — giữ cho các chỗ đang dùng */
export function glassCircle(c: ThemeColors, size: number): ViewStyle {
  return stickerSquare(c, size);
}

/** Chip / ô đang chọn: nền cam nhạt — chữ đi kèm dùng `c.brand.link` */
export function selectedPill(c: ThemeColors): ViewStyle {
  return {
    backgroundColor: c.brand.accentSoft,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.accentSoft,
  };
}

/** Thẻ / ô nội dung bo góc: mặt trắng, đường kẻ nhạt */
export function surfaceCard(c: ThemeColors): ViewStyle {
  return {
    borderRadius: Radius.xl,
    backgroundColor: c.brand.surface,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.line,
  };
}

/** Chiều cao ô nhập gọn nằm trong một dòng form (Giá, SĐT, Liên kết, Giờ) — kèm `hitSlop` 3 cho đủ 44 */
export const INLINE_FIELD_HEIGHT = 38;

/** Ô nhập gọn trong dòng form: mặt trắng, viền đủ tương phản để thấy ngay chỗ bấm để nhập */
export function inlineField(c: ThemeColors): ViewStyle {
  return {
    minHeight: INLINE_FIELD_HEIGHT,
    borderRadius: Radius.md,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.border,
    backgroundColor: c.brand.surface,
  };
}

/** Nút tròn mũi tên cuối thẻ danh sách */
export function arrowCircle(c: ThemeColors, size: number): ViewStyle {
  return {
    width: size,
    height: size,
    borderRadius: Radius.full,
    backgroundColor: c.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
  };
}

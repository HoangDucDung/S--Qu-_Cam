import { Platform, type ViewStyle } from 'react-native';

import type { ThemeColors } from '@/design/palettes';
import { Radius } from '@/design/tokens';

/**
 * Bộ style nút / chip / thẻ dùng chung — phong cách B+ "Sticker Pop × gà con":
 * viền mực dày (`brand.ink`, 2px) + bóng cứng lệch xuống phải (không nhoè), nền kem / cacao.
 * nút chính = viên thuốc đỏ mận (Sáng) / vàng (Tối); chip chưa chọn = viên thuốc kem viền mực;
 * đang chọn = nền vàng nhạt + viền mực, chữ màu chính.
 * Dùng trong `makeStyles`: `button: { ...primaryPill(c), minHeight: Spacing.buttonHeight }`.
 */

/** Độ dày viền sticker */
export const STICKER_BORDER = 2;
export const STICKER_SHADOW_OFFSET = 3;

/**
 * Bóng cứng lệch (sticker): iOS vẽ bóng không nhoè lệch `offset`; Android không vẽ được bóng lệch cứng
 * → bỏ bóng (viền mực vẫn đủ tách khối).
 */
export type StickerShadowStyle = Pick<ViewStyle, 'shadowColor' | 'shadowOffset' | 'shadowOpacity' | 'shadowRadius'>;

export function stickerShadow(c: ThemeColors, offset = STICKER_SHADOW_OFFSET): StickerShadowStyle {
  if (Platform.OS !== 'ios') return {};
  return {
    shadowColor: c.brand.ink,
    shadowOffset: { width: offset, height: offset },
    shadowOpacity: 1,
    shadowRadius: 0,
  };
}

/** Nút chính: viên thuốc màu chính, viền mực + bóng cứng */
export function primaryPill(c: ThemeColors): ViewStyle {
  return {
    borderRadius: Radius.full,
    backgroundColor: c.brand.primary,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    ...stickerShadow(c),
  };
}

/** Nút phụ / chip chưa chọn: viên thuốc kem, viền mực */
export function glassPill(c: ThemeColors): ViewStyle {
  return {
    borderRadius: Radius.full,
    backgroundColor: c.brand.surface,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
  };
}

/**
 * Nút icon B+ (quay lại, đóng, bộ lọc, chia sẻ…): Ô VUÔNG bo góc (≈ 1/3 cạnh, 44 → 14) mặt kem,
 * viền mực + bóng cứng nhỏ — như `icon-btn` trong artifact.
 */
export function stickerSquare(c: ThemeColors, size: number): ViewStyle {
  return {
    width: size,
    height: size,
    borderRadius: Math.round(size * 0.32),
    backgroundColor: c.brand.surface,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    ...stickerShadow(c, 2),
  };
}

/** Nút chỉ có icon — từ B+ là ô vuông sticker (`stickerSquare`); giữ tên cũ cho các chỗ đang dùng */
export function glassCircle(c: ThemeColors, size: number): ViewStyle {
  return stickerSquare(c, size);
}

/** Chip / ô đang chọn: nền vàng nhạt + viền mực — chữ đi kèm dùng `c.brand.primary` */
export function selectedPill(c: ThemeColors): ViewStyle {
  return {
    backgroundColor: c.brand.tabBar.selected,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
  };
}

/** Thẻ / ô nội dung bo góc: mặt kem, viền mực + bóng cứng (thẻ, khối tính năng, ô lựa chọn) */
export function surfaceCard(c: ThemeColors): ViewStyle {
  return {
    borderRadius: Radius.xl,
    backgroundColor: c.brand.surface,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    ...stickerShadow(c),
  };
}

/** Chiều cao ô nhập gọn nằm trong một dòng form (Giá, SĐT, Liên kết, Giờ) — kèm `hitSlop` 3 cho đủ 44 */
export const INLINE_FIELD_HEIGHT = 38;

/** Ô nhập gọn trong dòng form: mặt sáng, viền mực mảnh, bo 12 — để người dùng thấy ngay chỗ bấm để nhập */
export function inlineField(c: ThemeColors): ViewStyle {
  return {
    minHeight: INLINE_FIELD_HEIGHT,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: c.brand.ink,
    backgroundColor: c.brand.surface,
  };
}

/** Nút tròn mũi tên cuối thẻ danh sách: vòng vàng gà con viền mực */
export function arrowCircle(c: ThemeColors, size: number): ViewStyle {
  return {
    width: size,
    height: size,
    borderRadius: Radius.full,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    backgroundColor: c.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
  };
}

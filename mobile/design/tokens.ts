/**
 * Design Tokens — Sổ Quỹ
 *
 * Nguồn chính thức: file này + `palettes.ts`
 * KHÔNG hardcode màu sắc hay size ngoài file này.
 */

import { lightColors } from './palettes';

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------

/**
 * @deprecated Bảng màu B+ kem (giao diện duy nhất của app) — giữ cho chỗ không phải component và test.
 * Component dùng `useTheme()` / `makeStyles()` (design/palettes.ts).
 */
export const Colors = lightColors;

// ---------------------------------------------------------------------------
// Typography
// ---------------------------------------------------------------------------

/**
 * Họ font. `display` = Baloo 2 (tiêu đề tròn mập kiểu B+ "Sticker Pop", có dấu tiếng Việt) — dùng cho tiêu đề màn,
 * tiêu đề mục; chữ thân vẫn Inter.
 */
export const FontFamily = {
  display: 'Baloo2_800ExtraBold',
  displayBold: 'Baloo2_700Bold',
} as const;

export const Typography = {
  size: {
    xs: 11,
    sm: 12,
    icon: 14,
    base: 14,
    md: 16,
    lg: 18,
    xl: 21,
    '2xl': 26,
    '3xl': 31,
    authTitle: 40,
    profileBody: 15,        // Nhãn + giá trị thẻ, dòng cài đặt (profile.svg: chữ hoa cao ~11.6)
    profileSection: 16,     // Tiêu đề nhóm "Cài đặt"
    badge: 11,              // Số trên chấm đỏ
  },
  lineHeight: {
    xs: 16,
    sm: 17,
    icon: 18,
    base: 20,
    md: 22,
    lg: 25,
    xl: 28,
    '2xl': 33,
    '3xl': 38,
    profileBody: 19,
    profileSection: 21,
  },
  weight: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
  },
  letterSpacing: {
    tight: 0.3,
  },
} as const;

// ---------------------------------------------------------------------------
// Spacing (4px base grid)
// ---------------------------------------------------------------------------

export const Spacing = {
  iconGap: 8, // Khoảng cách giữa icon và text trong Button/Input
  buttonHeight: 44, // Chiều cao chuẩn cho nút (primary/secondary/social)
  socialButtonHeight: 30, // Chiều cao nút social compact (Google/Facebook theo Figma)
  socialButtonWidth: 115, // Chiều rộng nút social compact theo Figma
  inputHeight: 40, // Chiều cao input auth (Figma)
  authButtonHeight: 44, // Chiều cao nút auth primary/secondary (Figma)
  dividerLineWidth: 63, // Chiều rộng đường gạch trong divider "hoặc" (Figma node 808:313/808:314)
  homeHeaderPadding: 16,        // Padding trái/phải header màn Home — = homeGutter để header và nội dung thẳng mép
  homeHeaderPaddingTop: 74,     // Padding trên panel header màn Home (Figma)
  homeHeaderPaddingBottom: 8,   // Padding dưới panel header màn Home 
  homeGutter: 16,               // Lề trái/phải nội dung 
  tabBarInset: 16,               // Thanh tab nổi + nút nổi cách mép trái/phải màn
  minTouchTarget: 44,            // Vùng chạm tối thiểu cho phần tử bấm được
  // Màn Hồ sơ — số đo trên khung 402×874
  profileGutter: 18,             // Lề trái/phải nội dung (thẻ x=23 → 379)
  profilePaddingTop: 66,         // Lề trên màn Hồ sơ → thanh tiêu đề (theo yêu cầu, giống cách Home dùng homeHeaderPaddingTop)
  profileCardGap: 10,            // Khoảng cách dọc giữa các thẻ / dòng cài đặt
  profileNameCardHeight: 52,     // Thẻ Họ / Tên (rect 170×60)
  profileSettingsRowHeight: 40,  // Dòng cài đặt (rect 356×40)
  profileAvatarSize: 68,         // Avatar (circle r=40)
  profileCameraButtonSize: 26,   // Nút máy ảnh (circle r=13)
  profileCameraIconSize: 15,     // Icon máy ảnh trong nút
  profileBackButtonSize: 30,     // Nút quay lại (circle r=15)
  profileIconSize: 20,           // Icon vàng trong thẻ / dòng cài đặt
  // Ô nhập trong biểu mẫu
  pillFieldHeight: 40,           // Ô nhập 1 dòng + nút Lưu (SVG: 40 / 30 — nâng 44)
  noteFieldHeight: 88,          // Ô ghi chú (rect 356×100)
  fieldIconSize: 22,             // Icon cuối ô nhập (ghim, mắt xích, điện thoại)
  badgeSize: 18,                 // Chấm đỏ số chưa đọc
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

// ---------------------------------------------------------------------------
// Border Radius
// ---------------------------------------------------------------------------

export const Radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20, // Thẻ sticker B+
  '2xl': 24,
  input: 16, // Ô nhập auth (B+)
  social: 13, // Border-radius nút social compact (Google/Facebook theo Figma)
  authCard: 26, // Border-radius card login (Figma)
  pill: 40, // Border-radius pill button (secondary auth button — Figma)
  field: 16, // Ô nhập, thẻ giờ, ô ghi chú trong biểu mẫu (B+)
  full: 9999,
} as const;

/**
 * Chiều cao dòng cho chữ Baloo 2 (`FontFamily.display`). Font này cao tự nhiên ≈ 1.6 × cỡ chữ (ascent 1.078) và dấu
 * tiếng Việt trên chữ hoa ("Ể", "Ở") nằm sát đỉnh → `lineHeight` < ~1.4 × cỡ chữ làm iOS CẮT MẤT phần đầu chữ.
 * Mọi style Baloo có `lineHeight` PHẢI dùng hàm này (không ghi số tay).
 */
export function displayLineHeight(size: number): number {
  return Math.round(size * 1.45);
}

/**
 * Bảng màu theo giao diện — Tối (`darkColors`) và Sáng (`lightColors`), CÙNG cấu trúc.
 * Component đọc màu qua `useTheme()` / `makeStyles()` (theme/), KHÔNG import thẳng một bảng màu
 * (trừ chỗ cố ý cố định giao diện).
 *
 * Phong cách B+ "Sticker Pop × gà con": nền kem, viền mực nâu dày + bóng cứng lệch (`brand.ink`),
 * nút chính đỏ mận (Sáng) / vàng (Tối), nhấn vàng gà con (`brand.accent`).
 * Bản Tối = "đêm cacao": nền nâu cacao, chữ kem, cùng viền mực + bóng cứng.
 */

export const darkColors = {
  // Background
  bgBase: '#2B1D17',
  bgSurface: '#3A2820',
  bgElevated: '#47322A',

  // Gold — vàng gà con
  gold500: '#FFD04A',
  goldBorder: 'rgba(255,245,228,0.14)',
  goldBorderFocus: '#FFD04A',

  // Text
  textPrimary: '#FFF5E4',
  textSecondary: '#E3CBB4',
  textMuted: '#B89A85',
  textOnGold: '#3A231A',
  textOnWhite: '#3A231A',
  textHint: '#A88B78',

  // Neutrals / Social brand
  white: '#FFFFFF',
  black: '#000000',
  googleBlue: '#4285F4',

  // Divider
  dividerOnDark: 'rgba(255,245,228,0.14)',

  // Semantic
  error: '#F08A80',
  errorBg: 'rgba(240,138,128,0.16)',

  // Auth / Đăng nhập — đêm cacao
  auth: {
    backgroundDark: '#2B1D17',
    buttonPrimary: '#FFD04A',
    inputPlaceholder: 'rgba(255,245,228,0.45)',
    text: '#FFF5E4',               // Chữ trên thẻ auth
    onButtonPrimary: '#3A231A',    // Chữ trên nút chính
    accentText: '#FFD04A',         // Chữ nhấn: email, "Gửi lại", đếm ngược
    socialButtonBg: '#FFF5E4',     // Nền nút Google / Facebook
    socialButtonBorder: '#120A07',
  },

  // -------------------------------------------------------------------------
  // Brand palette — semantic
  // -------------------------------------------------------------------------
  brand: {
    primary: '#FFD04A',        // Vàng gà con — hành động chính, chữ nhấn, chip đang chọn
    primaryPressed: '#F2BC2E',
    secondary: '#F2A27A',      // Cam đào — nhấn phụ
    onPrimary: '#3A231A',      // Chữ / icon trên nền primary

    background: '#2B1D17',     // Nền màn hình (nâu cacao)
    surface: '#3A2820',        // Panel, thẻ
    surfaceMuted: '#47322A',
    placeholder: '#4E382E',    // Ô ảnh chưa có hình

    chip: '#3A2820',           // Chip chưa chọn
    chipDark: '#47322A',
    overlay: 'rgba(0,0,0,0.5)',    // Lớp phủ TỐI: nền sau hộp thoại, nhãn / nút đè lên ảnh

    favorite: '#F0574C',

    textOnDark: '#FFF5E4',            // Chữ chính trên nền màn
    textOnDarkMuted: 'rgba(255,245,228,0.65)',

    // B+ Sticker Pop
    ink: '#120A07',            // Viền dày + bóng cứng lệch của thẻ / nút / chip
    accent: '#FFD04A',         // Vàng gà con (nút tròn mũi tên, huy hiệu)
    onAccent: '#3A231A',
    chipActive: '#FFD04A',     // Chip lọc đang chọn (B+): Tối = vàng gà con
    onChipActive: '#3A231A',
    accentSoft: 'rgba(255,208,74,0.18)', // Nền nhãn nhỏ
    bubble: '#FFF5E4',         // Bong bóng thoại của gà con
    onBubble: '#3A231A',

    // Thanh tab nổi
    tabBar: {
      background: '#3A2820',
      border: '#120A07',
      shadow: '#120A07',
      inactive: 'rgba(255,245,228,0.7)',
      selected: 'rgba(255,208,74,0.18)',  // Nền viên thuốc tab / chip đang chọn
    },

    profile: {
      card: '#3A2820',
      backButton: '#3A2820',
      cameraButton: '#FFD04A',
    },

    // Nền màn (ScreenBackground): ấm nhẹ trên đỉnh → cacao; `sheen` ánh vàng góc trên phải, `glow` ánh mận góc dưới trái
    gradient: {
      top: '#4A3024',
      mid: '#2F2019',
      bottom: '#2B1D17',               // = background
      sheen: 'rgba(255,208,74,0.10)',
      glow: 'rgba(154,75,72,0.18)',
    },
    border: '#120A07',                    // Viền thẻ / ô nhập (mực)
    onOverlay: '#FFFFFF',                 // Chữ / icon đè lên ẢNH hoặc lớp phủ tối — trắng ở MỌI giao diện
    badge: '#F0574C',                     // Chấm đỏ số chưa đọc
    onBadge: '#FFFFFF',
  },
} as const;

/** Mọi giá trị là chuỗi màu — bỏ literal type của `as const` để bảng Sáng gán được */
type Widen<T> = { readonly [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };

export type ThemeColors = Widen<typeof darkColors>;
export type ColorScheme = 'light' | 'dark';

/**
 * Giao diện SÁNG — B+ gốc: nền kem, mực nâu, đỏ mận, vàng gà con. CÙNG cấu trúc với `darkColors` (tên token giữ
 * nguyên): ở giao diện Sáng, `textOnDark` = "chữ chính trên nền màn" (nâu mực), `surface` = thẻ kem sáng…
 * Màu đè lên ảnh (`onOverlay`, lớp phủ), camera, badge, màu thương hiệu Google/Facebook giữ như Tối.
 */
export const lightColors: ThemeColors = {
  // Background
  bgBase: '#FFF5E4',
  bgSurface: '#FFFCF6',
  bgElevated: '#FFF0D2',

  // Gold
  gold500: '#FFD04A',
  goldBorder: 'rgba(74,44,34,0.18)',
  goldBorderFocus: '#9A4B48',

  // Text
  textPrimary: '#3A231A',
  textSecondary: '#6B4E40',
  textMuted: '#8A6A58',
  textOnGold: '#3A231A',
  textOnWhite: '#3A231A',
  textHint: '#A88B78',

  // Neutrals / Social brand
  white: '#FFFFFF',
  black: '#000000',
  googleBlue: '#4285F4',

  // Divider
  dividerOnDark: 'rgba(74,44,34,0.15)',

  // Semantic
  error: '#C0392B',
  errorBg: 'rgba(192,57,43,0.10)',

  // Auth — B+ kem
  auth: {
    backgroundDark: '#FFF5E4',
    buttonPrimary: '#9A4B48',
    inputPlaceholder: 'rgba(58,35,26,0.45)',
    text: '#3A231A',
    onButtonPrimary: '#FFF5E4',
    accentText: '#9A4B48',
    socialButtonBg: '#FFFCF6',
    socialButtonBorder: '#4A2C22',
  },

  brand: {
    primary: '#9A4B48',        // Đỏ mận — nút chính, chữ nhấn
    primaryPressed: '#7E3A37',
    secondary: '#B5652E',
    onPrimary: '#FFF5E4',

    background: '#FFF5E4',     // Kem
    surface: '#FFFCF6',
    surfaceMuted: '#FFF0D2',
    placeholder: '#F2DFC2',

    chip: '#FFFCF6',
    chipDark: '#FFE9A6',
    overlay: 'rgba(0,0,0,0.4)',

    favorite: '#D9423A',

    textOnDark: '#3A231A',
    textOnDarkMuted: '#8A6A58',

    ink: '#4A2C22',
    accent: '#FFD04A',
    onAccent: '#3A231A',
    chipActive: '#4A2C22',     // Chip lọc đang chọn (B+): Sáng = đặc màu mực
    onChipActive: '#FFF5E4',
    accentSoft: '#FFE9A6',
    bubble: '#FFFCF6',
    onBubble: '#3A231A',

    tabBar: {
      background: '#FFFCF6',
      border: '#4A2C22',
      shadow: '#4A2C22',
      inactive: '#8A6A58',
      selected: '#FFE9A6',
    },

    profile: {
      card: '#FFFCF6',
      backButton: '#FFFCF6',
      cameraButton: '#FFD04A',
    },

    // Kem vàng nhạt trên đỉnh → kem
    gradient: {
      top: '#FFEBC0',
      mid: '#FFF5E4',
      bottom: '#FFF5E4',               // = background
      sheen: 'rgba(255,208,74,0.16)',
      glow: 'rgba(154,75,72,0.06)',
    },
    border: '#4A2C22',
    onOverlay: '#FFFFFF',
    badge: '#D9423A',
    onBadge: '#FFFFFF',
  },
};

export const PALETTES: Record<ColorScheme, ThemeColors> = {
  dark: darkColors,
  light: lightColors,
};

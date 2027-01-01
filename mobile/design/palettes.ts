/**
 * Bảng màu theo giao diện — Tối (`darkColors`) và Sáng (`lightColors`), CÙNG cấu trúc.
 * Component đọc màu qua `useTheme()` / `makeStyles()` (theme/), KHÔNG import thẳng một bảng màu
 * (trừ chỗ cố ý cố định giao diện).
 *
 * Phong cách màu cam: nền trắng, nút chính và đầu màn màu cam, chữ màu mực, khối nền cam nhạt; không viền đậm, không
 * bóng cứng. Cam (`brand.primary`) không đủ tương phản để làm CHỮ trên nền trắng → chữ / icon nhấn dùng `brand.link`.
 * App chỉ dùng bảng Sáng; bảng Tối giữ cùng cấu trúc.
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
    link: '#FFD04A',           // Chữ / icon nhấn trên nền màn (link, icon dòng cài đặt)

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
    ink: '#120A07',            // Nền đậm: nút mực, ảnh đại diện chưa có ảnh
    onInk: '#FFFFFF',          // Chữ / icon trên nền ink
    line: 'rgba(255,245,228,0.14)', // Đường kẻ, viền thẻ / chip
    accent: '#FFD04A',         // Vàng gà con (nút tròn mũi tên, huy hiệu)
    onAccent: '#3A231A',
    chipActive: '#FFD04A',     // Chip lọc đang chọn (B+): Tối = vàng gà con
    onChipActive: '#3A231A',
    accentSoft: 'rgba(255,208,74,0.18)', // Nền nhãn nhỏ
    glass: 'rgba(255,255,255,0.16)', // Nền nhãn nhỏ đè lên đầu màn màu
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

    // Màu loại quỹ (thẻ hình minh hoạ)
    fundType: { travel: '#6FD0FF', club: '#C9F04F', family: '#FFA6CB', class: '#BFA8FF', other: '#FFD439' },
    onFundType: '#1F1206',
  },
} as const;

/** Mọi giá trị là chuỗi màu — bỏ literal type của `as const` để bảng Sáng gán được */
type Widen<T> = { readonly [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };

export type ThemeColors = Widen<typeof darkColors>;
export type ColorScheme = 'light' | 'dark';

/**
 * Giao diện SÁNG — màu cam (bảng DUY NHẤT app đang dùng). CÙNG cấu trúc với `darkColors` nên tên token giữ nguyên:
 * `textOnDark` = "chữ chính trên nền màn" (mực), `surface` = thẻ trắng.
 */
export const lightColors: ThemeColors = {
  // Background
  bgBase: '#FFFFFF',
  bgSurface: '#FFFFFF',
  bgElevated: '#FFF5EA',

  // Gold (tên cũ) — cam
  gold500: '#FF7A00',
  goldBorder: '#F0E2D3',
  goldBorderFocus: '#FF5C00',

  // Text
  textPrimary: '#1F1206',
  textSecondary: '#6E5B4B',
  textMuted: '#6E5B4B',
  textOnGold: '#1F1206',
  textOnWhite: '#1F1206',
  textHint: '#6E5B4B',

  // Neutrals / Social brand
  white: '#FFFFFF',
  black: '#000000',
  googleBlue: '#4285F4',

  // Divider
  dividerOnDark: '#F0E2D3',

  // Semantic
  error: '#C21A3A',
  errorBg: '#FFE4E8',

  // Auth
  auth: {
    backgroundDark: '#FF7A00',
    buttonPrimary: '#FF7A00',
    inputPlaceholder: '#6E5B4B',
    text: '#1F1206',
    onButtonPrimary: '#1F1206',
    accentText: '#B84300',
    socialButtonBg: '#FFFFFF',
    socialButtonBorder: '#A08672',
  },

  brand: {
    primary: '#FF7A00',        // Cam — NỀN nút chính, đầu màn (không dùng làm chữ trên nền trắng)
    primaryPressed: '#FF8F26',
    secondary: '#FF5C00',
    onPrimary: '#1F1206',      // Chữ trên nền cam là mực, không phải trắng
    link: '#B84300',

    background: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceMuted: '#FFF5EA',
    placeholder: '#FFE8D1',

    chip: '#FFFFFF',
    chipDark: '#FFE8D1',
    overlay: 'rgba(31,18,6,0.56)',

    favorite: '#C21A3A',

    textOnDark: '#1F1206',
    textOnDarkMuted: '#6E5B4B',

    ink: '#1F1206',
    onInk: '#FFFFFF',
    line: '#F0E2D3',
    accent: '#FF7A00',
    onAccent: '#1F1206',
    chipActive: '#1F1206',
    onChipActive: '#FFFFFF',
    accentSoft: '#FFE8D1',
    glass: 'rgba(255,255,255,0.62)',
    bubble: '#FFFFFF',
    onBubble: '#1F1206',

    tabBar: {
      background: '#1F1206',
      border: '#1F1206',
      shadow: '#1F1206',
      inactive: '#E4D8CC',
      selected: '#FFE8D1',
    },

    profile: {
      card: '#FFFFFF',
      backButton: '#FFFFFF',
      cameraButton: '#FFFFFF',
    },

    // Nền màn: cam rất nhạt trên đỉnh → trắng
    gradient: {
      top: '#FFF5EA',
      mid: '#FFFFFF',
      bottom: '#FFFFFF',               // = background
      sheen: 'rgba(255,122,0,0.06)',
      glow: 'rgba(255,122,0,0.03)',
    },
    border: '#A08672',                 // Viền ô nhập, nút viền
    onOverlay: '#FFFFFF',
    badge: '#C21A3A',
    onBadge: '#FFFFFF',

    fundType: { travel: '#6FD0FF', club: '#C9F04F', family: '#FFA6CB', class: '#BFA8FF', other: '#FFD439' },
    onFundType: '#1F1206',
  },
};

export const PALETTES: Record<ColorScheme, ThemeColors> = {
  dark: darkColors,
  light: lightColors,
};

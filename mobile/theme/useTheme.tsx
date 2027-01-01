import React, { createContext, useContext } from 'react';

import { PALETTES, type ColorScheme, type ThemeColors } from '@/design/palettes';
import { useThemeStore, type ThemePreference } from '@/store/themeStore';

/** Ép một vùng giao diện cố định (VD camera / bảng tin luôn Tối) — null = theo lựa chọn người dùng */
const ForcedSchemeContext = createContext<ColorScheme | null>(null);

export interface Theme {
  scheme: ColorScheme;
  isDark: boolean;
  colors: ThemeColors;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}

/**
 * Giao diện hiện tại — B+ "Sticker Pop × gà con" CHỈ có nền kem (Sáng), y như artifact; bỏ giao diện Tối.
 * `ThemeScope` vẫn ép được một vùng (hiện không dùng). Không cần Provider bọc ngoài.
 */
export function useTheme(): Theme {
  const forced = useContext(ForcedSchemeContext);
  const preference = useThemeStore((s) => s.preference);
  const setPreference = useThemeStore((s) => s.setPreference);
  const scheme: ColorScheme = forced ?? 'light';
  return { scheme, isDark: scheme === 'dark', colors: PALETTES[scheme], preference, setPreference };
}

/** Bọc một vùng để luôn dùng một giao diện (VD `<ThemeScope scheme="dark">` cho màn chụp / bảng tin) */
export function ThemeScope({ scheme, children }: { scheme: ColorScheme; children: React.ReactNode }) {
  return <ForcedSchemeContext.Provider value={scheme}>{children}</ForcedSchemeContext.Provider>;
}

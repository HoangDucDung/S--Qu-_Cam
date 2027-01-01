import { Appearance } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

/** Giao diện người dùng chọn ở Hồ sơ → Cài đặt → Giao diện (chỉ Sáng / Tối, không có "Theo máy") */
export type ThemePreference = 'light' | 'dark';

/** Lần đầu mở app (chưa chọn): lấy theo cài đặt máy lúc đó, không rõ → Tối; sau đó cố định theo lựa chọn */
export function initialThemePreference(): ThemePreference {
  // `?.`: một số test mock `react-native` không có Appearance
  return Appearance?.getColorScheme?.() === 'light' ? 'light' : 'dark';
}

interface ThemeState {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}

/** Lưu trên máy */
export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      preference: initialThemePreference(),
      setPreference: (preference) => set({ preference }),
    }),
    {
      name: 'soquy.theme.v1',
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ preference: state.preference }),
      // Bản cũ lưu 'system' ("Theo máy") → chốt theo cài đặt máy hiện tại
      migrate: (persisted) => {
        const p = (persisted as { preference?: unknown } | null)?.preference;
        return { preference: p === 'light' || p === 'dark' ? p : initialThemePreference() } as ThemeState;
      },
    }
  )
);

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDeviceLanguage } from '@/lib/i18n/deviceLanguage';

/** Ngôn ngữ giao diện — Hồ sơ → Cài đặt → Ngôn ngữ */
export type Language = 'vi' | 'en';
export type LanguagePreference = Language | 'system';

export const LANGUAGES: readonly Language[] = ['vi', 'en'];

/** Tên ngôn ngữ luôn viết bằng chính ngôn ngữ đó (không dịch) */
export const LANGUAGE_NAMES: Record<Language, string> = {
  vi: 'Tiếng Việt',
  en: 'English',
};

interface LanguageState {
  language: Language;
  preference: LanguagePreference;
  isHydrated: boolean;
  setLanguage: (preference: LanguagePreference) => void;
  refreshDeviceLanguage: () => void;
}

const storage = createJSONStorage<Pick<LanguageState, 'preference'>>(() => AsyncStorage);

function resolve(preference: LanguagePreference): Language {
  return preference === 'system' ? getDeviceLanguage() : preference;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set, get) => ({
      language: getDeviceLanguage(),
      preference: 'system',
      isHydrated: false,
      setLanguage: (preference) => set({ preference, language: resolve(preference) }),
      refreshDeviceLanguage: () => {
        const state = get();
        if (!state.isHydrated || state.preference !== 'system') return;
        const language = getDeviceLanguage();
        if (state.language !== language) set({ language });
      },
    }),
    {
      name: 'soquy.language.v1',
      storage: {
        async getItem(name) {
          try {
            return (await storage?.getItem(name)) ?? null;
          } catch {
            // Không chặn splash hoặc ghi đè lựa chọn cũ khi bộ nhớ lỗi.
            return null;
          }
        },
        setItem: (name, value) => storage?.setItem(name, value),
        removeItem: (name) => storage?.removeItem(name),
      },
      partialize: (state) => ({ preference: state.preference }),
      merge: (saved, current) => {
        // Bản cũ chỉ lưu language khi người dùng xác nhận lựa chọn.
        const legacy = saved as Partial<LanguageState> | undefined;
        const value = legacy?.preference ?? legacy?.language;
        const preference = value === 'vi' || value === 'en' ? value : 'system';
        return { ...current, isHydrated: true, preference, language: resolve(preference) };
      },
    }
  )
);

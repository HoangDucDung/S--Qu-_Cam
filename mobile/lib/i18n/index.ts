/**
 * Đa ngôn ngữ (Tiếng Việt / English) kiểu gettext: CHUỖI TIẾNG VIỆT LÀ KHOÁ, bản tiếng Anh tra trong `en.ts`.
 * - Trong code: `t('Đăng xuất')`, có biến: `t('Lịch sử của {name}', { name })`.
 * - Hằng cấp module (dựng một lần lúc nạp file): đánh dấu `tk('Đã lưu')` rồi dịch lúc hiển thị `t(LABEL)`.
 * - `ErrorMessage` (constants/errorMessage.ts) tự dịch khi đọc — không cần bọc.
 * - Component vẽ lại khi đổi ngôn ngữ nhờ `useStyles()` (makeStyles) theo dõi ngôn ngữ; component không có
 *   `useStyles` thì gọi `useLanguage()`.
 * Thiếu bản dịch → hiện tiếng Việt (test `i18n.test.ts` bắt chuỗi thiếu).
 */
import { useLanguageStore, type Language } from '@/store/languageStore';
import { EN } from '@/lib/i18n/en';

const DICTIONARIES: Record<Language, Readonly<Record<string, string>> | null> = { vi: null, en: EN };

/** Thay `{key}` bằng giá trị */
function fill(template: string, values?: Record<string, string | number>): string {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

export function currentLanguage(): Language {
  return useLanguageStore.getState().language;
}

/** Dịch chuỗi tiếng Việt sang ngôn ngữ hiện tại (đọc lúc gọi — gọi trong lúc render / xử lý, không ở cấp module) */
export function t(vi: string, values?: Record<string, string | number>): string {
  const dict = DICTIONARIES[currentLanguage()];
  return fill(dict?.[vi] ?? vi, values);
}

/** Đánh dấu chuỗi cần dịch nhưng CHƯA dịch (hằng cấp module) — dịch lúc dùng bằng `t(...)` */
export function tk<S extends string>(vi: S): S {
  return vi;
}

/** Theo dõi ngôn ngữ để component vẽ lại khi đổi (đã có sẵn trong `useStyles()`) */
export function useLanguage(): Language {
  return useLanguageStore((s) => s.language);
}

/** Locale cho `toLocaleDateString` / `Intl` */
export function currentLocale(): string {
  return currentLanguage() === 'en' ? 'en-US' : 'vi-VN';
}

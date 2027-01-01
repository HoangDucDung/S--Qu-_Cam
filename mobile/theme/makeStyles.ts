import { StyleSheet } from 'react-native';

import type { ColorScheme, ThemeColors } from '@/design/palettes';
import { useTheme } from '@/theme/useTheme';
import { useLanguage } from '@/lib/i18n';

/** Kiểu đối tượng style mà `StyleSheet.create` nhận (RN 0.88 không export tên riêng) */
type StylesInput = Parameters<typeof StyleSheet.create>[0];

/**
 * Style theo giao diện: `const useStyles = makeStyles((c) => ({ card: { backgroundColor: c.brand.surface } }))`,
 * trong component `const styles = useStyles()`. StyleSheet tạo MỘT lần cho mỗi giao diện (cache) — không tạo lại mỗi render.
 *
 * Hook này cũng THEO DÕI NGÔN NGỮ (lib/i18n): đổi Tiếng Việt / English → mọi component có `useStyles()` vẽ lại
 * với chữ mới, và `styles` đổi tham chiếu nên `useMemo` / `useCallback` có `styles` trong deps cũng tính lại.
 */
export function makeStyles<S extends StylesInput>(factory: (c: ThemeColors) => S & StylesInput) {
  const sheets: Partial<Record<ColorScheme, Readonly<S>>> = {};
  const cache: Record<string, Readonly<S>> = {};
  return function useStyles(): Readonly<S> {
    const { scheme, colors } = useTheme();
    const language = useLanguage();
    const key = `${scheme}:${language}`;
    const cached = cache[key];
    if (cached) return cached;
    const sheet = sheets[scheme] ?? (StyleSheet.create(factory(colors)) as Readonly<S>);
    sheets[scheme] = sheet;
    // Bản sao nông theo ngôn ngữ → tham chiếu mới, cùng style đã đăng ký
    const created = { ...sheet } as Readonly<S>;
    cache[key] = created;
    return created;
  };
}

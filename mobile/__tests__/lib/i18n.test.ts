/**
 * Đa ngôn ngữ (lib/i18n): Tiếng Việt là khoá, English tra trong `en.ts`.
 * Test "phủ bản dịch" quét mã nguồn: mọi `t('…')` / `tk('…')` và mọi chuỗi trong `ErrorMessage` phải có bản tiếng Anh.
 */
import fs from 'fs';
import path from 'path';
import { act, renderHook } from '@testing-library/react-native';
import { t, tk, currentLocale } from '@/lib/i18n';
import { EN } from '@/lib/i18n/en';
import { useLanguageStore } from '@/store/languageStore';
import { ErrorMessage, ErrorMessageVi, formatMessage } from '@/constants/errorMessage';
import { resolveErrorMessage } from '@/lib/errors/resolveErrorMessage';
import { ErrorCode } from '@/constants/errorCode';
import { ApiError } from '@/types/ApiError';
import { legalDocumentTitle } from '@/constants/legalDocuments';
import { makeStyles } from '@/theme/makeStyles';
import { MAIN_TABS } from '@/components/business/MainTabBar';

const ROOT = path.resolve(__dirname, '..', '..');
const SOURCE_DIRS = ['app', 'components', 'hooks', 'lib', 'constants', 'store', 'types', 'theme', 'design'];

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sourceFiles(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

/** Chuỗi nháy đơn ngay sau `t(` / `tk(` (gỡ escape như JS) */
function translatedLiterals(src: string): string[] {
  const out: string[] = [];
  const re = /(?<![\w.])tk?\(\s*'((?:\\.|[^'\\])*)'/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    out.push(m[1].replace(/\\(.)/g, (_s, ch: string) => (ch === 'n' ? '\n' : ch)));
  }
  return out;
}

function leaves(obj: object): string[] {
  return Object.values(obj).flatMap((v) => (typeof v === 'string' ? [v] : leaves(v as object)));
}

const set = (language: 'vi' | 'en') => act(() => useLanguageStore.setState({ language }));

describe('bản dịch tiếng Anh', () => {
  it('mọi chuỗi trong code và ErrorMessage đều có bản tiếng Anh, placeholder {…} khớp', () => {
    const keys = new Set<string>(leaves(ErrorMessageVi));
    for (const dir of SOURCE_DIRS) {
      for (const file of sourceFiles(path.join(ROOT, dir))) {
        if (file.endsWith(path.join('lib', 'i18n', 'index.ts'))) continue; // ví dụ trong comment
        translatedLiterals(fs.readFileSync(file, 'utf8')).forEach((k) => keys.add(k));
      }
    }
    expect(keys.size).toBeGreaterThan(100);
    const missing = [...keys].filter((k) => !(k in EN));
    expect(missing).toEqual([]);
    const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    const mismatched = Object.entries(EN).filter(([vi, en]) => placeholders(vi).join() !== placeholders(en).join());
    expect(mismatched).toEqual([]);
  });
});

describe('t()', () => {
  it('mặc định Tiếng Việt; English tra từ điển; điền biến; thiếu bản dịch → giữ tiếng Việt', () => {
    expect(t('Đăng xuất')).toBe('Đăng xuất');
    expect(t('Chào {name}, mở hồ sơ', { name: 'Bình' })).toBe('Chào Bình, mở hồ sơ');
    expect(currentLocale()).toBe('vi-VN');

    set('en');
    expect(t('Đăng xuất')).toBe('Log out');
    expect(t('Chào {name}, mở hồ sơ', { name: 'Bình' })).toBe(EN['Chào {name}, mở hồ sơ'].replace('{name}', 'Bình'));
    expect(t('Chuỗi chưa dịch')).toBe('Chuỗi chưa dịch');
    expect(currentLocale()).toBe('en-US');
  });

  it('tk() chỉ đánh dấu, không dịch; getter ở hằng cấp module dịch lúc đọc', () => {
    set('en');
    expect(tk('Đăng xuất')).toBe('Đăng xuất');
    expect(MAIN_TABS[0].label).toBe('Funds');
    set('vi');
    expect(MAIN_TABS[0].label).toBe('Quỹ');
  });
});

describe('ErrorMessage / resolveErrorMessage', () => {
  it('đọc lúc nào dịch theo ngôn ngữ lúc đó ; formatMessage điền biến', () => {
    expect(ErrorMessage.system.network).toBe('Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng.');
    set('en');
    expect(ErrorMessage.system.network).toBe("Can't connect to the server. Please check your network.");
    expect(formatMessage('{count} / {max}', { count: 1, max: 5 })).toBe('1 / 5');
  });

  it('bảng tra mã lỗi không bị giữ ngôn ngữ lúc nạp file', () => {
    const error = new ApiError(422, ErrorCode.auth.phoneNumberAlreadyExists, 'x');
    expect(resolveErrorMessage(error)).toBe('Số điện thoại đã được tài khoản khác sử dụng.');
    set('en');
    expect(resolveErrorMessage(error)).toBe('This phone number is already used by another account.');
  });
});

describe('legalDocumentTitle', () => {
  it('theo ngôn ngữ đang chọn', () => {
    expect(legalDocumentTitle('terms')).toBe('Điều khoản sử dụng');
    set('en');
    expect(legalDocumentTitle('terms')).toBe('Terms of Use');
  });
});

describe('makeStyles theo dõi ngôn ngữ', () => {
  it('đổi ngôn ngữ → component vẽ lại, styles đổi tham chiếu (useMemo theo styles tính lại)', () => {
    const useStyles = makeStyles(() => ({ box: { padding: 1 } }));
    let renders = 0;
    const { result } = renderHook(() => {
      renders += 1;
      return useStyles();
    });
    const before = result.current;
    set('en');
    expect(renders).toBe(2);
    expect(result.current).not.toBe(before);
    expect(result.current.box).toBe(before.box);
  });
});

import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDeviceLanguage, languageFromLocale } from '@/lib/i18n/deviceLanguage';
import { useLanguageStore } from '@/store/languageStore';

const state = useLanguageStore.getState;
const storageKey = 'soquy.language.v1';
const device = jest.requireMock('expo-localization').getLocales as jest.Mock;
const setLocale = (languageTag: string) => device.mockReturnValue([{ languageTag }]);

describe('Chọn ngôn ngữ theo thiết bị', () => {
  afterEach(() => {
    setLocale('vi-VN');
  });

  it.each([
    ['vi-VN', 'vi'],
    ['vi', 'vi'],
    ['VI-vn', 'vi'],
    ['en-US', 'en'],
    ['fr-FR', 'en'],
    ['', 'en'],
    [null, 'en'],
    [undefined, 'en'],
  ] as const)('locale %s → %s', (locale, expected) => {
    expect(languageFromLocale(locale)).toBe(expected);
  });

  it('không đọc được locale → tiếng Anh', () => {
    device.mockReturnValueOnce([]);
    expect(getDeviceLanguage()).toBe('en');
    device.mockImplementationOnce(() => {
      throw new Error('Locale unavailable');
    });
    expect(getDeviceLanguage()).toBe('en');
  });

  it('máy mới và khi mở lại ứng dụng tự theo thiết bị cho tới khi chọn thủ công', async () => {
    setLocale('fr-FR');
    await AsyncStorage.removeItem(storageKey);
    await useLanguageStore.persist.rehydrate();
    expect(state()).toMatchObject({ isHydrated: true, preference: 'system', language: 'en' });

    setLocale('vi-VN');
    state().refreshDeviceLanguage();
    expect(state().language).toBe('vi');
    state().setLanguage('en');
    state().refreshDeviceLanguage();
    expect(state().language).toBe('en');
    expect(JSON.parse((await AsyncStorage.getItem(storageKey))!).state.preference).toBe('en');
    await useLanguageStore.persist.rehydrate();
    expect(state()).toMatchObject({ preference: 'en', language: 'en' });

    state().setLanguage('system');
    expect(state().language).toBe('vi');
    setLocale('en-US');
    await useLanguageStore.persist.rehydrate();
    expect(state()).toMatchObject({ preference: 'system', language: 'en' });
  });

  it('giữ ngôn ngữ đã lưu từ phiên bản cũ', async () => {
    setLocale('vi');
    await AsyncStorage.setItem(storageKey, JSON.stringify({ version: 0, state: { language: 'en' } }));
    await useLanguageStore.persist.rehydrate();
    state().refreshDeviceLanguage();
    expect(state()).toMatchObject({ preference: 'en', language: 'en' });
  });
});

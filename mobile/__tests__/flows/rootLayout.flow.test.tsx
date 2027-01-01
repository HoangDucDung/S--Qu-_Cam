/**
 * TEST LUỒNG — Root layout THẬT (app/_layout.tsx)
 *
 * Root layout giữ splash screen tới khi font Inter tải xong (hoặc lỗi), rồi dựng
 * SafeAreaProvider + QueryClientProvider + Stack. Các test luồng khác dùng root layout
 * tương đương với QueryClient mới mỗi test (testing/flow/renderApp.tsx).
 */
import '@/testing/flow/flowMocks';
import { screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import * as SplashScreen from 'expo-splash-screen';
import {
  setupFlowEnv,
  teardownFlowEnv,
  waitForPath,
} from '@/testing/flow/flowHelpers';

jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn().mockResolvedValue(true),
  hideAsync: jest.fn().mockResolvedValue(true),
}));

jest.mock('@expo-google-fonts/inter', () => ({
  useFonts: jest.fn(),
  Inter_400Regular: 1,
  Inter_500Medium: 2,
  Inter_600SemiBold: 3,
  Inter_700Bold: 4,
}));

const fonts = jest.requireMock('@expo-google-fonts/inter') as { useFonts: jest.Mock };

function realAppRoutes() {
  return {
    _layout: require('@/app/_layout').default,
    index: require('@/app/index').default,
    'auth/login': require('@/app/auth/login').default,
    'auth/register': require('@/app/auth/register').default,
    'auth/verify-email': require('@/app/auth/verify-email').default,
    'auth/verify-2fa': require('@/app/auth/verify-2fa').default,
    'auth/forgot-password': require('@/app/auth/forgot-password').default,
    '(tabs)/_layout': require('@/app/(tabs)/_layout').default,
    '(tabs)/index': require('@/app/(tabs)/index').default,
    '(tabs)/profile': require('@/app/(tabs)/profile').default,
  };
}

beforeEach(async () => {
  await setupFlowEnv();
  (SplashScreen.hideAsync as jest.Mock).mockClear();
});
afterEach(teardownFlowEnv);

describe('Root layout (app/_layout.tsx)', () => {
  it('chặn tự ẩn splash ngay khi nạp module', () => {
    require('@/app/_layout');
    expect(SplashScreen.preventAutoHideAsync).toHaveBeenCalled();
  });

  it('font chưa tải xong → không render gì, splash vẫn hiện', () => {
    fonts.useFonts.mockReturnValue([false, null]);

    renderRouter(realAppRoutes(), { initialUrl: '/' });

    // ExpoRoot luôn bọc một SafeAreaProvider rỗng; root layout trả null → không có con nào
    const tree = screen.toJSON() as { children: unknown[] | null } | null;
    expect(tree?.children ?? null).toBeNull();
    expect(screen.queryByTestId('login-card')).toBeNull();
    expect(SplashScreen.hideAsync).not.toHaveBeenCalled();
  });

  it('font tải xong → ẩn splash, dựng app và điều hướng (chưa đăng nhập → Login)', async () => {
    fonts.useFonts.mockReturnValue([true, null]);

    renderRouter(realAppRoutes(), { initialUrl: '/' });

    await waitForPath('/auth/login');
    expect(SplashScreen.hideAsync).toHaveBeenCalled();
    expect(await screen.findByTestId('login-card')).toBeTruthy();
  });

  it('font tải LỖI → vẫn ẩn splash và chạy app bằng font hệ thống', async () => {
    fonts.useFonts.mockReturnValue([false, new Error('font fail')]);

    renderRouter(realAppRoutes(), { initialUrl: '/' });

    await waitForPath('/auth/login');
    expect(SplashScreen.hideAsync).toHaveBeenCalled();
  });
});

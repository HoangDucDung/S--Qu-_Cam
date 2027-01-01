import { useEffect, useMemo } from "react";
import { AppState, StatusBar } from "react-native";
import { useLanguageStore } from '@/store/languageStore';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, type Theme } from "expo-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { ThemeColors } from "@/design/palettes";
import * as SplashScreen from "expo-splash-screen";
import {
  useFonts,
  BeVietnamPro_400Regular,
  BeVietnamPro_500Medium,
  BeVietnamPro_600SemiBold,
  BeVietnamPro_700Bold,
} from "@expo-google-fonts/be-vietnam-pro";
import { Unbounded_700Bold } from "@expo-google-fonts/unbounded";
import { useTheme } from '@/theme/useTheme';
import { useForceLogout } from '@/hooks/auths/useForceLogout';
import { AppToastHost } from '@/components/business/AppToastHost';
import { ConfirmDialogHost } from '@/components/business/ConfirmDialogHost';
import { LegalConsentGate } from '@/components/business/LegalConsentGate';
import { LegalDocumentSheet } from '@/components/business/LegalDocumentSheet';

// Ngăn không cho Splash Screen ẩn đi cho đến khi Fonts được tải xong
SplashScreen.preventAutoHideAsync();

/**
 * Theme điều hướng trùng màu giao diện đang dùng (Sáng / Tối). Không khai báo thì React Navigation dùng theme
 * sáng mặc định → nền trắng của khung màn lộ ra thành viền mỗi lần chuyển màn (hiệu ứng trượt / tab).
 */
function navThemeFor(colors: ThemeColors, isDark: boolean): Theme {
  const base = isDark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.brand.primary,
      background: colors.brand.background,
      card: colors.brand.surface,
      border: colors.brand.surface,
      text: colors.brand.textOnDark,
    },
  };
}

// Khởi tạo QueryClient cho TanStack Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function RootLayout() {
  const languageReady = useLanguageStore((s) => s.isHydrated);
  // 401 sau khi refresh-token thất bại → xoá phiên + về Đăng nhập, kể cả khi mở app thẳng vào một màn bằng link sâu
  useForceLogout();
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') useLanguageStore.getState().refreshDeviceLanguage();
    });
    return () => subscription.remove();
  }, []);

  const { colors, isDark } = useTheme();
  const navTheme = useMemo(() => navThemeFor(colors, isDark), [colors, isDark]);
  const [loaded, error] = useFonts({
    BeVietnamPro_400Regular,
    BeVietnamPro_500Medium,
    BeVietnamPro_600SemiBold,
    BeVietnamPro_700Bold,
    // Tiêu đề (FontFamily.display)
    Unbounded_700Bold,
  });

  // Đợi cả ngôn ngữ đã lưu để tránh hiển thị thoáng qua bản dịch khác.
  useEffect(() => {
    if (languageReady && (loaded || error)) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error, languageReady]);

  // Render null (giữ nguyên Splash Screen) nếu font chưa sẵn sàng
  if (!languageReady || (!loaded && !error)) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        {/* Chữ thanh trạng thái theo giao diện (màn luôn Tối như camera tự đặt lại khi đang mở) */}
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
        <ThemeProvider value={navTheme}>
          <Stack
            screenOptions={{
              headerShown: false,
              // Cùng màu nền các màn
              contentStyle: { backgroundColor: colors.brand.background },
            }}
          >
            <Stack.Screen name="auth/login" />
            <Stack.Screen name="auth/apple" options={{ animation: 'none' }} />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="profile-info" />
            <Stack.Screen name="funds/create" />
            <Stack.Screen name="funds/[id]/index" />
            <Stack.Screen name="funds/[id]/edit" />
            <Stack.Screen name="funds/[id]/invite" />
          </Stack>
          {/* Thông báo kiểu app (thay popup hệ thống cho xác nhận nhẹ) */}
          <AppToastHost />
          {/* Hộp xác nhận thao tác phá huỷ (Xoá, Đăng xuất, Bỏ thay đổi…) — popup chung thay Alert hệ thống */}
          <ConfirmDialogHost />
          {/* Chưa đồng ý Điều khoản / Chính sách bản hiện hành → che toàn app, chỉ Đồng ý / Đăng xuất */}
          <LegalConsentGate />
          <LegalDocumentSheet />
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

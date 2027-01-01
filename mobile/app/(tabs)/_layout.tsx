import React from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';

import { MainTabBar, MAIN_TABS } from '@/components/business/MainTabBar';
import { useTabRefresh } from '@/hooks/business/useTabRefresh';
import { useProfile } from '@/hooks/business/useProfile';

import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

/** Hiệu ứng đổi tab: mờ dần 150ms */
const TAB_FADE = { animation: 'timing', config: { duration: 150 } } as const;

const titleOf = (name: string) => MAIN_TABS.find((t) => t.name === name)?.label ?? name;

/**
 * Nhóm tab chính (đã đăng nhập): thanh tab nổi `MainTabBar`.
 * Thêm tab mới: tạo file trong `app/(tabs)`, thêm dòng vào `MAIN_TABS`, khai báo `<Tabs.Screen>` ở đây và
 * dữ liệu cần làm mới trong `TAB_REFRESH_KEYS`.
 */
export default function TabLayout() {
  const { colors } = useTheme();
  const styles = useStyles();
  // Hồ sơ luôn có trong cache khi ở nhóm tab chính → cổng đồng ý điều khoản (`LegalConsentGate`) đọc được.
  // Cùng key với màn Trang chủ / Hồ sơ → không gọi trùng.
  useProfile();
  // Chuyển qua lại giữa các tab → tải lại dữ liệu của tab vừa mở
  const refreshTab = useTabRefresh();

  return (
    <View style={styles.root}>
      <Tabs
        tabBar={(props) => <MainTabBar {...props} />}
        screenListeners={({ route }) => ({ focus: () => refreshTab(route.name) })}
        screenOptions={{
          headerShown: false,
          // Nền khung từng tab — không để trắng lộ ra khi đổi tab
          sceneStyle: { backgroundColor: colors.brand.background },
          // Đổi tab: mờ dần nhanh — đủ mượt mà không làm chậm thao tác
          animation: 'fade',
          transitionSpec: TAB_FADE,
        }}
      >
        <Tabs.Screen name="index" options={{ title: titleOf('index') }} />
        <Tabs.Screen name="profile" options={{ title: titleOf('profile') }} />
      </Tabs>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: {
    flex: 1,
    backgroundColor: c.brand.background,
  },
}));

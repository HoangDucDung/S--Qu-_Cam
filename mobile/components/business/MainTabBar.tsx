import React, { type ComponentProps } from 'react';
import type { Tabs } from 'expo-router';

import { FloatingTabBar, type FloatingTabItem } from '@/components/business/FloatingTabBar';
import { showComingSoon } from '@/lib/feedback';
import { t, useLanguage } from '@/lib/i18n';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** Các tab theo thứ tự hiển thị; icon viền khi chưa chọn, icon đặc khi đang chọn (Apple HIG) */
export const MAIN_TABS: { name: string; label: string; icon: FloatingTabItem['icon']; iconFocused: FloatingTabItem['iconFocused'] }[] = [
  { name: 'index', get label() { return t('Quỹ'); }, icon: 'wallet-outline', iconFocused: 'wallet' },
  { name: 'profile', get label() { return t('Cá nhân'); }, icon: 'person-outline', iconFocused: 'person' },
];

/** Vị trí mục "Thông báo" (TB-03 chưa làm: bấm vào chỉ báo đang phát triển, không có màn riêng) */
const NOTIFICATIONS_INDEX = 1;

/**
 * Thanh tab chính. Thêm tab → thêm dòng vào `MAIN_TABS` + `<Tabs.Screen>` ở `app/(tabs)/_layout.tsx`.
 * Cần nút hành động ở giữa → truyền `center` cho `FloatingTabBar`; cần chấm đỏ → đặt `badge` cho tab.
 * expo-router 58 đưa `emitter` + `navigateToTab` cho `tabBar` (KHÔNG có `navigation`).
 */
export function MainTabBar({ state, emitter, navigateToTab }: TabBarProps) {
  useLanguage(); // vẽ lại khi đổi ngôn ngữ
  const items: FloatingTabItem[] = MAIN_TABS.flatMap((tab) => {
    const index = state.routes.findIndex((r) => r.name === tab.name);
    if (index < 0) return [];
    const route = state.routes[index];
    const focused = state.index === index;
    return [
      {
        key: route.key,
        label: tab.label,
        icon: tab.icon,
        iconFocused: tab.iconFocused,
        focused,
        testID: `tab-${tab.name}`,
        onPress: () => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        },
      },
    ];
  });

  items.splice(NOTIFICATIONS_INDEX, 0, {
    key: 'notifications',
    label: t('Thông báo'),
    icon: 'notifications-outline',
    iconFocused: 'notifications',
    focused: false,
    testID: 'tab-notifications',
    onPress: () => showComingSoon(t('Thông báo giao dịch')),
  });

  return <FloatingTabBar items={items} />;
}

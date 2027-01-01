import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { UnreadBadge } from '@/components/ui/UnreadBadge';
import { TAB_BAR_HEIGHT, tabBarBottomPadding } from '@/constants/layout';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { stickerShadow } from '@/theme/controls';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

export interface FloatingTabItem {
  key: string;
  /** Chữ dưới icon — ngắn, một từ nếu được (Apple HIG) */
  label: string;
  icon: IoniconName;
  /** Icon khi đang chọn — dạng đặc (HIG: "Prefer filled symbols") */
  iconFocused: IoniconName;
  focused: boolean;
  onPress: () => void;
  badge?: number;
  testID?: string;
}

interface FloatingTabBarProps {
  items: FloatingTabItem[];
  /** Nút hành động ở GIỮA thanh (chia đôi các tab) — bỏ trống thì không có */
  center?: React.ReactNode;
  testID?: string;
  /** Màu của quỹ đang mở → thanh trắng, mục đang chọn có nền màu này (FR-027). Bỏ trống → thanh màu mực của cả app */
  accent?: string;
}

const ICON_SIZE = 22;

/**
 * Thanh tab nổi màu mực, bo tròn hết, nổi đè lên nội dung, cách mép màn:
 * - Mỗi tab có icon trên, chữ dưới; tab đang chọn màu cam, icon đặc, chữ đậm.
 * - Ô GIỮA là nút hành động (`center`).
 * - Badge chỉ cho thông tin quan trọng.
 */
export function FloatingTabBar({ items, center, testID = 'main-tab-bar', accent }: FloatingTabBarProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const half = Math.ceil(items.length / 2);

  return (
    // Khung trong suốt, đè lên nội dung (absolute) — nội dung trải hết màn và cuộn ra sau thanh.
    // box-none: chạm vào khoảng trống quanh viên thuốc rơi xuống nội dung bên dưới.
    <View
      style={[styles.container, { paddingBottom: tabBarBottomPadding(insets.bottom) }]}
      pointerEvents="box-none"
      testID={testID}
    >
      <View style={[styles.shadow, accent ? styles.light : undefined]}>
      <View style={[styles.bar, accent ? styles.light : undefined]} testID="tab-bar-glass">
      <View style={styles.row} accessibilityRole="tablist">
        {items.flatMap((item, index) => {
          const color = accent
            ? item.focused ? colors.brand.textOnDark : colors.brand.textOnDarkMuted
            : item.focused ? colors.brand.primary : colors.brand.tabBar.inactive;
          const tab = (
            <Pressable
              key={item.key}
              onPress={item.onPress}
              style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
              accessibilityRole="tab"
              accessibilityState={{ selected: item.focused }}
              accessibilityLabel={item.label}
              testID={item.testID}
            >
              <View style={accent ? [styles.iconPill, item.focused && { backgroundColor: accent }] : undefined}>
                <Ionicons name={item.focused ? item.iconFocused : item.icon} size={ICON_SIZE} color={color} />
                {item.badge ? <UnreadBadge count={item.badge} style={styles.badge} /> : null}
              </View>
              <Text style={[styles.label, item.focused && styles.labelFocused, { color }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                {item.label}
              </Text>
            </Pressable>
          );
          // Ô giữa: sau nửa đầu các tab
          return center && index === half - 1 ? [tab, <React.Fragment key="center">{center}</React.Fragment>] : [tab];
        })}
      </View>
      </View>
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  // Nổi thật: đè lên nội dung, không chiếm chỗ trong bố cục, không có nền
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.tabBarInset,
    paddingTop: Spacing[2],
  },
  shadow: {
    borderRadius: Radius.full,
    backgroundColor: c.brand.tabBar.background,
    ...stickerShadow(c),
  },
  bar: {
    height: TAB_BAR_HEIGHT,
    backgroundColor: c.brand.tabBar.background,
    borderRadius: Radius.full,
  },
  light: {
    backgroundColor: c.brand.surface,
  },
  iconPill: {
    width: 52,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[2],
  },
  tab: {
    flex: 1,
    height: 58,
    gap: Spacing[1],
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  label: {
    fontFamily: 'BeVietnamPro_500Medium',
    fontSize: Typography.size.xs,
  },
  labelFocused: {
    fontFamily: 'BeVietnamPro_700Bold',
  },
  badge: {
    position: 'absolute',
    top: -Spacing[1],
    right: -Spacing[3],
  },
  pressed: {
    opacity: 0.6,
  },
}));

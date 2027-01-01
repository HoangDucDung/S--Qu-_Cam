import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { UnreadBadge } from '@/components/ui/UnreadBadge';
import { TAB_BAR_HEIGHT, tabBarBottomPadding } from '@/constants/layout';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { STICKER_BORDER, stickerShadow } from '@/theme/controls';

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
}

const ICON_SIZE = 22;
const ICON_SIZE_FOCUSED = 18;

/**
 * Thanh tab nổi — B+ "Sticker Pop × gà con" (artifact "B+ · Trang chủ"):
 * - Thanh kem đặc bo 24, viền mực dày + bóng cứng lệch, nổi đè lên nội dung, cách mép màn.
 * - Tab đang chọn = viên vàng gà con viền mực, icon đặc + CHỮ nằm ngang; tab khác chỉ icon viền (nhãn đọc qua trợ năng).
 * - Ô GIỮA là nút hành động (`center`) — ô vuông màu chính, khác hẳn tab.
 * - Badge chỉ cho thông tin quan trọng.
 */
export function FloatingTabBar({ items, center, testID = 'main-tab-bar' }: FloatingTabBarProps) {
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
      <View style={styles.shadow}>
      <View style={styles.bar} testID="tab-bar-glass">
      <View style={styles.row} accessibilityRole="tablist">
        {items.flatMap((item, index) => {
          const color = item.focused ? colors.brand.onAccent : colors.brand.tabBar.inactive;
          const tab = (
            <Pressable
              key={item.key}
              onPress={item.onPress}
              style={({ pressed }) => [styles.tab, item.focused && styles.tabFocused, pressed && styles.pressed]}
              accessibilityRole="tab"
              accessibilityState={{ selected: item.focused }}
              accessibilityLabel={item.label}
              testID={item.testID}
            >
              <View style={[styles.pill, item.focused && styles.pillFocused]} testID={item.testID ? `${item.testID}-pill` : undefined}>
                <View>
                  <Ionicons
                    name={item.focused ? item.iconFocused : item.icon}
                    size={item.focused ? ICON_SIZE_FOCUSED : ICON_SIZE}
                    color={color}
                  />
                  {item.badge ? <UnreadBadge count={item.badge} style={styles.badge} /> : null}
                </View>
                {item.focused ? (
                  <Text style={[styles.label, { color }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                    {item.label}
                  </Text>
                ) : null}
              </View>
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
  // Bóng cứng lệch kiểu sticker (B+) ở lớp ngoài
  shadow: {
    borderRadius: Radius['2xl'],
    ...stickerShadow(c),
  },
  // Mặt kem đặc + viền mực dày (B+ "Sticker Pop")
  bar: {
    height: TAB_BAR_HEIGHT,
    backgroundColor: c.brand.surface,
    borderRadius: Radius['2xl'],
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.tabBar.border,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[2],
  },
  tab: {
    flex: 1,
    height: Spacing.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  // Tab đang chọn rộng hơn để chứa chữ
  tabFocused: {
    flex: 2,
  },
  pill: {
    height: Spacing.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: Spacing[2],
    borderRadius: Radius.lg,
    borderWidth: STICKER_BORDER,
    borderColor: 'transparent',
  },
  pillFocused: {
    backgroundColor: c.brand.accent,
    borderColor: c.brand.ink,
    paddingHorizontal: Spacing[3],
  },
  label: {
    fontFamily: 'Inter_700Bold',
    fontSize: Typography.size.sm,
    flexShrink: 1,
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

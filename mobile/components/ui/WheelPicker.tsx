import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { selectedPill } from '@/theme/controls';

export interface WheelOption<T> {
  value: T;
  label: string;
}

interface WheelPickerProps<T> {
  options: WheelOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Nhãn trợ năng cho cả nhóm */
  accessibilityLabel?: string;
  testID?: string;
}

/** Chiều cao một dòng — đủ vùng chạm 44 */
export const WHEEL_ITEM_HEIGHT = 44;
/** Số dòng nhìn thấy (lẻ → dòng giữa là giá trị đang chọn) */
const VISIBLE_ROWS = 5;
const PAD = WHEEL_ITEM_HEIGHT * Math.floor(VISIBLE_ROWS / 2);

/**
 * Bánh xe chọn giá trị kiểu iOS: cuộn dọc, tự hít vào từng dòng, giá trị đang chọn LUÔN ở giữa
 * (dải viên thuốc vàng nhạt giống tab đang chọn). Dòng càng xa tâm càng nhỏ + mờ.
 * Chạm một dòng → cuộn nó vào giữa và chọn luôn.
 */
export function WheelPicker<T>({ options, value, onChange, accessibilityLabel, testID }: WheelPickerProps<T>) {
  const styles = useStyles();
  const scrollRef = useRef<React.ComponentRef<typeof Animated.ScrollView> | null>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => Object.is(o.value, value)),
  );
  const lastIndex = useRef(selectedIndex);

  // Giá trị đổi từ ngoài (VD mở lại bảng) → cuộn tới đúng dòng
  useEffect(() => {
    if (lastIndex.current === selectedIndex) return;
    lastIndex.current = selectedIndex;
    scrollRef.current?.scrollTo({ y: selectedIndex * WHEEL_ITEM_HEIGHT, animated: true });
  }, [selectedIndex]);

  const commit = (index: number) => {
    const clamped = Math.min(options.length - 1, Math.max(0, index));
    if (clamped === lastIndex.current) return;
    lastIndex.current = clamped;
    onChange(options[clamped].value);
  };

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    commit(Math.round(e.nativeEvent.contentOffset.y / WHEEL_ITEM_HEIGHT));
  };

  const pressRow = (index: number) => {
    scrollRef.current?.scrollTo({ y: index * WHEEL_ITEM_HEIGHT, animated: true });
    commit(index);
  };

  return (
    <View style={styles.container} accessibilityRole="adjustable" accessibilityLabel={accessibilityLabel} testID={testID}>
      {/* Dải đang chọn ở giữa — nằm dưới chữ */}
      <View style={styles.band} pointerEvents="none" />
      <Animated.ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM_HEIGHT}
        decelerationRate="fast"
        contentContainerStyle={styles.content}
        contentOffset={{ x: 0, y: selectedIndex * WHEEL_ITEM_HEIGHT }}
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={(e) => {
          // Kéo rồi thả không quán tính → không có momentum end
          if (Math.abs(e.nativeEvent.velocity?.y ?? 0) < 0.05) handleScrollEnd(e);
        }}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
      >
        {options.map((item, index) => {
          const center = index * WHEEL_ITEM_HEIGHT;
          const distance = Animated.subtract(scrollY, center);
          const opacity = distance.interpolate({
            inputRange: [-PAD, 0, PAD],
            outputRange: [0.3, 1, 0.3],
            extrapolate: 'clamp',
          });
          const scale = distance.interpolate({
            inputRange: [-PAD, 0, PAD],
            outputRange: [0.86, 1, 0.86],
            extrapolate: 'clamp',
          });
          const selected = index === selectedIndex;
          return (
            <Pressable
              key={item.label}
              onPress={() => pressRow(index)}
              style={styles.row}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected }}
            >
              <Animated.Text
                style={[styles.text, selected && styles.textSelected, { opacity, transform: [{ scale }] }]}
                numberOfLines={1}
              >
                {item.label}
              </Animated.Text>
            </Pressable>
          );
        })}
      </Animated.ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  container: {
    height: WHEEL_ITEM_HEIGHT * VISIBLE_ROWS,
    justifyContent: 'center',
  },
  content: {
    paddingVertical: PAD,
  },
  band: {
    ...StyleSheet.absoluteFill,
    ...selectedPill(c),
    top: PAD,
    bottom: PAD,
    borderRadius: WHEEL_ITEM_HEIGHT / 2,
  },
  row: {
    height: WHEEL_ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_500Medium',
    fontSize: Typography.size.lg,
  },
  textSelected: {
    color: c.brand.link,
    fontFamily: 'BeVietnamPro_700Bold',
  },
}));

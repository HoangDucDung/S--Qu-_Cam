import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { Radius, Spacing } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { t } from '@/lib/i18n';

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Nhãn trợ năng cho lớp phủ (bấm ra ngoài để đóng) */
  backdropLabel?: string;
  /**
   * Kéo xuống ở BẤT KỲ đâu trên bảng để đóng (bảng không có nội dung cuộn, VD `ActionSheet`).
   * Mặc định chỉ kéo ở dải thanh nắm trên đỉnh — tránh tranh cử chỉ với danh sách / bánh xe cuộn bên trong.
   */
  dragAnywhere?: boolean;
  /** Hiển thị nội dung ở giữa mà vẫn giữ cùng Modal. */
  centered?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const OPEN_MS = 260;
const CLOSE_MS = 200;
/** Quãng trượt khi chưa đo được chiều cao bảng */
const FALLBACK_OFFSET = 480;
/** Kéo quá quãng này (hoặc vuốt nhanh) → đóng */
const DRAG_CLOSE_DISTANCE = 80;
const DRAG_CLOSE_VELOCITY = 0.8;
/** Bắt đầu nhận là kéo khi đi dọc quá 6 px */
const DRAG_SLOP = 6;
/** Jest: đóng ngay (test kiểm tra nội dung biến mất đồng bộ) */
const ANIMATE_EXIT = process.env.NODE_ENV !== 'test';

/**
 * Bảng trượt lên từ đáy: lớp phủ tối MỜ DẦN tại chỗ, chỉ phần bảng trượt lên
 * (Modal `animationType="slide"` kéo cả lớp phủ đen trượt theo — trông như một khối đen đẩy lên).
 * Đóng: bấm ra ngoài · kéo bảng xuống (thanh nắm, hoặc cả bảng khi `dragAnywhere`) · nút Back Android.
 * Bảng trượt xuống + lớp phủ mờ đi rồi mới gỡ Modal. Tự chừa vùng home indicator.
 */
export function BottomSheet({
  visible,
  onClose,
  children,
  backdropLabel = t('Đóng'),
  dragAnywhere = false,
  centered = false,
  style,
  testID,
}: BottomSheetProps) {
  const styles = useStyles();
  const bottomInset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const [mounted, setMounted] = useState(visible);
  const [height, setHeight] = useState(FALLBACK_OFFSET);
  const progress = useRef(new Animated.Value(0)).current;
  // Độ lệch khi người dùng đang kéo bảng xuống (cộng vào vị trí trượt)
  const drag = useRef(new Animated.Value(0)).current;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (visible) {
      drag.setValue(0);
      setMounted(true);
      Animated.timing(progress, {
        toValue: 1,
        duration: OPEN_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      return;
    }
    if (!ANIMATE_EXIT) {
      progress.setValue(0);
      setMounted(false);
      return;
    }
    Animated.timing(progress, {
      toValue: 0,
      duration: CLOSE_MS,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setMounted(false);
    });
  }, [visible, progress, drag]);

  const { grabberPan, sheetPan } = useMemo(() => {
    const isVerticalDrag = (_: unknown, g: { dx: number; dy: number }) =>
      g.dy > DRAG_SLOP && Math.abs(g.dy) > Math.abs(g.dx);
    const springBack = () =>
      Animated.spring(drag, { toValue: 0, useNativeDriver: true, bounciness: 4 }).start();
    const handlers = {
      onPanResponderMove: (_: unknown, g: { dy: number }) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_: unknown, g: { dy: number; vy: number }) => {
        if (g.dy > DRAG_CLOSE_DISTANCE || g.vy > DRAG_CLOSE_VELOCITY) {
          onCloseRef.current();
          return;
        }
        springBack();
      },
      onPanResponderTerminate: springBack,
      // Đang kéo bảng thì không nhường cử chỉ cho thành phần khác (ScrollView, Modal…)
      onPanResponderTerminationRequest: () => false,
    };
    return {
      // Thanh nắm: nhận cử chỉ NGAY KHI CHẠM — chỉ chờ "move" thì trên máy thật (nhất là Android) chạm vào View trơn
      // không thành responder nên kéo không ăn
      grabberPan: PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        ...handlers,
      }),
      // Cả bảng (`dragAnywhere`): chỉ giành cử chỉ khi KÉO dọc xuống, để các mục bấm được bên trong vẫn nhận chạm
      sheetPan: PanResponder.create({
        onMoveShouldSetPanResponderCapture: isVerticalDrag,
        onMoveShouldSetPanResponder: isVerticalDrag,
        ...handlers,
      }),
    };
  }, [drag]);

  // Giữ nguyên nút Animated giữa các lần vẽ lại (onLayout đổi `height`) để giá trị kéo luôn gắn vào bảng đang hiển thị
  const translateY = useMemo(
    () => Animated.add(progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }), drag),
    [progress, drag, height]
  );

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.root, centered && styles.centered]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: progress }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={backdropLabel}
          />
        </Animated.View>
        <Animated.View
          style={[
            centered ? styles.centeredContent : styles.sheet,
            !centered && { paddingBottom: bottomInset + Spacing[4], transform: [{ translateY }] },
            style,
          ]}
          pointerEvents={centered ? 'box-none' : 'auto'}
          onLayout={centered ? undefined : (e) => setHeight(e.nativeEvent.layout.height)}
          testID={testID}
          {...(dragAnywhere && !centered ? sheetPan.panHandlers : null)}
        >
          {/* Dải thanh nắm: luôn kéo xuống được để đóng */}
          {!centered ? <View
            style={styles.grabberZone}
            {...grabberPan.panHandlers}
            testID="bottom-sheet-grabber"
            accessibilityLabel={t('Kéo xuống để đóng')}
          >
            <View style={styles.grabber} />
          </View> : null}
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    backgroundColor: c.brand.overlay,
  },
  centered: {
    justifyContent: 'center',
    padding: Spacing.profileGutter,
  },
  centeredContent: {
    flex: 1,
    justifyContent: 'center',
  },
  sheet: {
    backgroundColor: c.brand.surface,
    borderTopLeftRadius: Radius.authCard,
    borderTopRightRadius: Radius.authCard,
    paddingHorizontal: Spacing.homeGutter,
    gap: Spacing[1],
  },
  // Vùng kéo cao đủ chạm (≥ 44, thanh nắm nhỏ nằm giữa)
  grabberZone: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: Spacing.minTouchTarget,
  },
  // Thanh nắm nhỏ ở đỉnh bảng (gợi ý bảng trượt từ đáy, kéo xuống để đóng)
  grabber: {
    width: 36,
    height: 5,
    borderRadius: Radius.full,
    backgroundColor: c.brand.textOnDarkMuted,
    opacity: 0.35,
  },
}));

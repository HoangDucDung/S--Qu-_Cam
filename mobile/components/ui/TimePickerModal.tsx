import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, Text, View, type ListRenderItem } from 'react-native';
import { Popup } from '@/components/ui/Popup';
import { Radius, Spacing, Typography, FontFamily } from '@/design/tokens';
import type { TimeOfDay } from '@/types/business/TimeOfDay';
import { makeStyles } from '@/theme/makeStyles';
import { t } from '@/lib/i18n';

interface TimePickerModalProps {
  visible: boolean;
  title: string;
  /** Giá trị đánh dấu sẵn khi mở */
  initial: TimeOfDay;
  onConfirm: (time: TimeOfDay) => void;
  onCancel: () => void;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
/** Đủ từng phút 0–59 (không làm tròn bước 5) */
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const ITEM_HEIGHT = Spacing.minTouchTarget;
const VISIBLE_ROWS = 5;

/** Phút ngoài 0–59 (dữ liệu lỗi) → kẹp lại để luôn có một ô được chọn */
const clampMinute = (minute: number): number => Math.min(59, Math.max(0, Math.floor(minute)));

interface ColumnProps {
  data: number[];
  selected: number;
  /** Đơn vị đã dịch ("giờ" / "phút") — dùng trong nhãn trợ năng */
  unit: string;
  onSelect: (value: number) => void;
}

const getItemLayout = (_: ArrayLike<number> | null | undefined, index: number) => ({
  length: ITEM_HEIGHT,
  offset: ITEM_HEIGHT * index,
  index,
});

function Column({ data, selected, unit, onSelect }: ColumnProps) {
  const styles = useStyles();
  const renderItem: ListRenderItem<number> = useCallback(
    ({ item }) => {
      const isSelected = item === selected;
      return (
        <Pressable
          onPress={() => onSelect(item)}
          style={[styles.item, isSelected && styles.itemSelected]}
          accessibilityRole="radio"
          accessibilityLabel={t('Chọn {item} {unit}', { item, unit })}
          accessibilityState={{ selected: isSelected }}
        >
          <Text style={[styles.itemText, isSelected && styles.itemTextSelected]}>
            {item.toString().padStart(2, '0')}
          </Text>
        </Pressable>
      );
    },
    [selected, unit, onSelect, styles]
  );

  // Đưa giá trị đang chọn ra giữa cột khi mở
  const initialIndex = Math.max(0, data.indexOf(selected) - Math.floor(VISIBLE_ROWS / 2));

  return (
    <FlatList
      style={styles.column}
      data={data}
      keyExtractor={(item) => item.toString()}
      renderItem={renderItem}
      getItemLayout={getItemLayout}
      // Không dùng initialScrollIndex: nó bỏ render các mục phía trên vị trí bắt đầu
      contentOffset={{ x: 0, y: initialIndex * ITEM_HEIGHT }}
      // Danh sách ngắn (≤ 60 mục) — render hết để mọi lựa chọn đều truy cập được bằng trợ năng
      initialNumToRender={data.length}
      showsVerticalScrollIndicator={false}
      accessibilityRole="radiogroup"
    />
  );
}

/** Bộ chọn giờ:phút (24 giờ, phút 0–59) cho thẻ giờ mở/đóng cửa — popup chung `Popup`, JS thuần, không cần module native */
export function TimePickerModal({ visible, title, initial, onConfirm, onCancel }: TimePickerModalProps) {
  const styles = useStyles();
  const [hour, setHour] = useState(initial.hour);
  const [minute, setMinute] = useState(clampMinute(initial.minute));

  // Mỗi lần mở lại bắt đầu từ giá trị hiện tại của thẻ
  useEffect(() => {
    if (visible) {
      setHour(initial.hour);
      setMinute(clampMinute(initial.minute));
    }
  }, [visible, initial.hour, initial.minute]);

  return (
    <Popup
      visible={visible}
      onClose={onCancel}
      align="center"
      title={title}
      actions={[
        { label: t('Huỷ'), onPress: onCancel },
        { label: t('Xong'), onPress: () => onConfirm({ hour, minute }) },
      ]}
    >
      <View style={styles.columns}>
        <Column data={HOURS} selected={hour} unit={t('giờ')} onSelect={setHour} />
        <Text style={styles.separator}>:</Text>
        <Column data={MINUTES} selected={minute} unit={t('phút')} onSelect={setMinute} />
      </View>
    </Popup>
  );
}

const useStyles = makeStyles((c) => ({
  columns: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: ITEM_HEIGHT * VISIBLE_ROWS,
    gap: Spacing[3],
  },
  column: {
    flexGrow: 0,
    width: Spacing[16],
    height: ITEM_HEIGHT * VISIBLE_ROWS,
  },
  separator: {
    color: c.brand.textOnDark,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.xl,
  },
  item: {
    height: ITEM_HEIGHT,
    borderRadius: Radius.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Ô đang chọn: nền vàng nhạt + viền mực (giống chip đang chọn) — nổi rõ trên nền popup Sáng lẫn Tối
  itemSelected: {
    backgroundColor: c.brand.tabBar.selected,
    borderWidth: 2,
    borderColor: c.brand.line,
  },
  itemText: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'BeVietnamPro_500Medium',
    fontSize: Typography.size.lg,
  },
  itemTextSelected: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_700Bold',
  },
}));

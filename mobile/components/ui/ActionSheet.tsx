import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FontFamily, Radius, Spacing, Typography } from '@/design/tokens';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { DashedDivider } from '@/components/ui/DashedDivider';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { STICKER_BORDER, surfaceCard } from '@/theme/controls';
import { GuardedPressable } from '@/components/ui/GuardedPressable';
import { PopupView } from '@/components/ui/PopupView';
import { t } from '@/lib/i18n';

export interface ActionSheetAction {
  label: string;
  /** Trả Promise → mục khoá tới khi xong */
  onPress: () => unknown;
  /** Xác nhận trong cùng bảng để tránh mở hai Modal đồng thời. */
  confirmation?: { title?: string; message: string; label: string };
  /** Hành động phá huỷ (Xoá, Huỷ kết bạn) → chữ + icon đỏ */
  destructive?: boolean;
  /** Icon Ionicons trong ô vuông bên trái (VD 'eye-outline', 'create-outline', 'trash-outline') */
  icon?: React.ComponentProps<typeof Ionicons>['name'];
}

interface ActionSheetProps {
  visible: boolean;
  title?: string;
  actions: ActionSheetAction[];
  onClose: () => void;
  testID?: string;
}

/** Ô icon bên trái mỗi dòng */
const ICON_BOX = 36;

/**
 * Bảng tuỳ chọn trượt lên từ đáy (thay Alert nhiều nút — Android chỉ hiện tối đa 3 nút): tiêu đề,
 * các dòng trong MỘT khung sticker ngăn nét đứt (ô icon vuông viền mực + chữ đậm; phá huỷ = đỏ). KHÔNG có nút "Huỷ":
 * bấm ra ngoài hoặc kéo bảng xuống để đóng.
 * Bấm một mục → đóng bảng rồi chạy hành động (GuardedPressable: chặn bấm hai lần khi bảng đang đóng). Primitive thuần, không gọi hook nghiệp vụ.
 */
export function ActionSheet({ visible, title, actions, onClose, testID }: ActionSheetProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [pending, setPending] = useState<ActionSheetAction | null>(null);
  const close = () => {
    setPending(null);
    onClose();
  };
  const confirmation = pending?.confirmation;

  return (
    // Không có nút "Huỷ": bấm ra ngoài hoặc kéo bảng xuống để đóng
    <BottomSheet visible={visible} onClose={close} testID={testID} dragAnywhere centered={Boolean(confirmation)}>
      {pending && confirmation ? (
        <PopupView
          title={confirmation.title ?? pending.label}
          scrollable
          testID="action-confirm-popup"
          actions={[
            { label: t('Huỷ'), onPress: close },
            {
              label: confirmation.label,
              variant: pending.destructive ? 'destructive' : 'primary',
              onPress: () => {
                close();
                return pending.onPress();
              },
            },
          ]}
        >
          <Text style={styles.confirmMessage}>{confirmation.message}</Text>
        </PopupView>
      ) : (
        <>
          {title ? (
            <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
              {title}
            </Text>
          ) : null}
          <View style={styles.box}>
            {actions.map((action, i) => {
              const tint = action.destructive ? colors.brand.favorite : colors.brand.textOnDark;
              return (
                <React.Fragment key={action.label}>
                  {i > 0 ? <DashedDivider /> : null}
                  <GuardedPressable
                    onPress={() => {
                      if (action.confirmation) {
                        setPending(action);
                        return;
                      }
                      close();
                      return action.onPress();
                    }}
                    style={({ pressed }) => [styles.option, pressed && styles.pressed]}
                    accessibilityRole="button"
                    accessibilityLabel={action.label}
                  >
                    {action.icon ? (
                      <View style={[styles.iconBox, action.destructive && styles.iconBoxDanger]}>
                        <Ionicons name={action.icon} size={18} color={tint} />
                      </View>
                    ) : null}
                    <Text style={[styles.optionText, action.destructive && styles.destructive]} numberOfLines={1}>
                      {action.label}
                    </Text>
                  </GuardedPressable>
                </React.Fragment>
              );
            })}
          </View>
        </>
      )}
    </BottomSheet>
  );
}

const useStyles = makeStyles((c) => ({
  confirmMessage: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_500Medium',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
    textAlign: 'center',
  },
  title: {
    color: c.brand.textOnDark,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.lg,
    marginBottom: Spacing[3],
  },
  box: {
    ...surfaceCard(c),
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[1],
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    minHeight: 56,
    paddingVertical: Spacing[2],
  },
  iconBox: {
    width: ICON_BOX,
    height: ICON_BOX,
    borderRadius: Radius.md + 2,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.line,
    backgroundColor: c.brand.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxDanger: {
    backgroundColor: c.brand.surface,
  },
  optionText: {
    flex: 1,
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.size.base,
  },
  destructive: {
    color: c.brand.favorite,
  },
  pressed: {
    opacity: 0.7,
  },
}));

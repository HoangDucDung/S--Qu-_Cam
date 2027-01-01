import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

interface SettingsExpandRowProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  /** Các dòng con (thường là `SettingsRow grouped`) hiện khi mở */
  children: React.ReactNode;
  testID?: string;
  /** Mở sẵn lúc đầu (mặc định thu) */
  defaultExpanded?: boolean;
}

/**
 * Dòng cài đặt mở / thu (dạng "combobox" trong nhóm `SettingsGroup`): cùng giao diện `SettingsRow grouped`, mũi tên ⌄ xoay
 * khi mở; bấm lại để thu. mục "Điều khoản & quyền riêng tư" ở Hồ sơ.
 */
export function SettingsExpandRow({ icon, label, children, testID, defaultExpanded = false }: SettingsExpandRowProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <View>
      <Pressable
        testID={testID}
        onPress={() => setExpanded((open) => !open)}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded }}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={styles.iconBox}>
          <Ionicons name={icon} size={22} color={colors.brand.link} />
        </View>
        <Text style={styles.label} numberOfLines={2}>
          {label}
        </Text>
        <Ionicons
          name="chevron-down"
          size={18}
          color={colors.brand.textOnDarkMuted}
          style={expanded ? styles.chevronOpen : undefined}
        />
      </Pressable>
      {expanded ? <View style={styles.children}>{children}</View> : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  // Cùng kích thước dòng `SettingsRow grouped`
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    minHeight: 68,
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[3],
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.brand.accentSoft,
  },
  pressed: {
    opacity: 0.8,
  },
  label: {
    flex: 1,
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.size.profileBody,
    lineHeight: Typography.lineHeight.profileBody,
  },
  chevronOpen: {
    transform: [{ rotate: '180deg' }],
  },
  // Dòng con thụt vào để thấy rõ thuộc mục cha
  children: {
    paddingLeft: Spacing[5],
  },
}));

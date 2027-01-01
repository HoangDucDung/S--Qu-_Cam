import React from 'react';
import { Platform, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { STICKER_BORDER, stickerShadow } from '@/theme/controls';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';

interface SettingsSwitchRowProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  /** null → đang tải (khoá công tắc) */
  value: boolean | null;
  onValueChange: (on: boolean) => void;
  testID?: string;
  /** Nằm trong `SettingsGroup` → dòng phẳng cao 52 */
  grouped?: boolean;
}

/**
 * Dòng cài đặt có công tắc — cùng khung với `SettingsRow` (icon vàng + nhãn), công tắc căn giữa theo chiều cao dòng.
 * iOS: công tắc 51×31 thu nhỏ một chút cho cân với dòng 40.
 */
export function SettingsSwitchRow({ icon, label, value, onValueChange, testID, grouped = false }: SettingsSwitchRowProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={grouped ? styles.groupedRow : styles.row}>
      <Ionicons name={icon} size={Spacing.profileIconSize} color={colors.brand.primary} />
      <Text style={[styles.label, grouped && styles.labelGrouped]} numberOfLines={1}>
        {label}
      </Text>
      <View style={styles.switchBox}>
        <Switch
          value={value === true}
          disabled={value === null}
          accessibilityState={{ disabled: value === null }}
          onValueChange={onValueChange}
          trackColor={{ true: colors.brand.primary, false: colors.brand.chipDark }}
          thumbColor={Platform.OS === 'android' ? colors.brand.onOverlay : undefined}
          ios_backgroundColor={colors.brand.chipDark}
          style={styles.switch}
          accessibilityLabel={label}
          testID={testID}
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    minHeight: Spacing.profileSettingsRowHeight, // Cùng chiều cao SettingsRow
    paddingHorizontal: Spacing[4],
    // B+: mỗi dòng là một thẻ sticker (mặt kem, viền mực, bóng cứng nhỏ)
    backgroundColor: c.brand.surface,
    borderRadius: Radius.lg,
    borderWidth: STICKER_BORDER,
    borderColor: c.brand.ink,
    ...stickerShadow(c, 2),
  },
  groupedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    minHeight: 52,
    paddingHorizontal: Spacing[3] + 2,
  },
  label: {
    flex: 1,
    color: c.brand.textOnDark,
    fontFamily: 'Inter_400Regular',
    fontSize: Typography.size.profileBody,
    lineHeight: Typography.lineHeight.profileBody,
  },
  labelGrouped: {
    fontFamily: 'Inter_700Bold',
  },
  // Khung giãn hết chiều cao dòng → công tắc luôn nằm đúng giữa (Android Switch có lề dọc riêng)
  switchBox: {
    alignSelf: 'stretch',
    justifyContent: 'center',
  },
  switch: Platform.select({
    ios: { transform: [{ scale: 0.85 }] },
    default: { marginVertical: 0 },
  }),
}));

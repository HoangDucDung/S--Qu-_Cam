import React from 'react';
import { Text, View } from 'react-native';
import { FundPicture } from '@/components/business/FundPicture';
import { GuardedPressable } from '@/components/ui/GuardedPressable';
import { FontFamily, Radius, Spacing, Typography, displayLineHeight } from '@/design/tokens';
import { formatMoney, fundRoleName, fundTypeName } from '@/lib/format/fund';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import type { FundSummary } from '@/types/business/Fund';

interface FundCardProps {
  fund: FundSummary;
  onPress: () => void;
}

/** Thẻ quỹ ở danh sách: nền theo loại, ảnh hoặc hình, tên, số dư, vai trò. Nút sửa chỉ có ở trang chi tiết (FR-033). */
export function FundCard({ fund, onPress }: FundCardProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const balance = formatMoney(fund.balance);
  const role = fundRoleName(fund);
  return (
    <GuardedPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${fund.name}, ${fundTypeName(fund.type, fund.customTypeName)}, ${balance}, ${role}`}
      testID={`fund-card-${fund.id}`}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.brand.fundType[fund.type] },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.picture}>
        <FundPicture type={fund.type} imageUri={fund.imageUrl} imageSize={76} artSize={88} />
      </View>
      <Text style={styles.name} numberOfLines={1} ellipsizeMode="tail">
        {fund.name}
      </Text>
      <Text style={styles.balance} numberOfLines={1} ellipsizeMode="tail">
        {balance}
      </Text>
      <Text style={styles.role}>{role}</Text>
    </GuardedPressable>
  );
}

const useStyles = makeStyles((c) => ({
  card: {
    minHeight: 196,
    justifyContent: 'flex-end',
    // Chừa chỗ cho hình khi chữ phóng to
    paddingTop: 104,
    paddingHorizontal: Spacing[4],
    paddingBottom: Spacing[4],
    borderRadius: Radius['2xl'],
    overflow: 'hidden',
  },
  picture: {
    position: 'absolute',
    right: 8,
    top: 10,
  },
  name: {
    color: c.brand.onFundType,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.base,
    lineHeight: 20,
  },
  balance: {
    marginTop: Spacing[1],
    color: c.brand.onFundType,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.base,
    lineHeight: displayLineHeight(Typography.size.base),
  },
  role: {
    color: c.brand.onFundType,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm,
  },
  pressed: {
    opacity: 0.85,
  },
}));

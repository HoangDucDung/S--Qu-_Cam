import React from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { formatPriceFull } from '@/lib/format/formatPrice';
import { parsePriceInput } from '@/lib/format/priceInput';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import { glassPill, inlineField, selectedPill } from '@/theme/controls';
import { PRICE_CURRENCIES, type PriceCurrency } from '@/types/business/PriceCurrency';
import { t } from '@/lib/i18n';

interface PriceInputProps {
  /** null = chưa nhập */
  amount: number | null;
  currency: PriceCurrency;
  onChange: (amount: number | null, currency: PriceCurrency) => void;
  /** Nhãn trợ năng của ô số (đã dịch) — mặc định "Số tiền" */
  accessibilityLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  /** Có nền ô viên thuốc (đứng riêng, VD bảng lọc); mặc định trong suốt để nằm trong dòng form */
  framed?: boolean;
  /** Ô số có khung ô nhập gọn — thấy rõ chỗ bấm để nhập */
  boxed?: boolean;
  testID?: string;
}

const CURRENCY_LABEL: Record<PriceCurrency, string> = { VND: 'VNĐ', USD: 'USD' };

/** Số chữ số tối đa: đủ cho 5.000.000 (VND) — vượt trần thì validate báo lỗi */
const MAX_DIGITS = 9;

/**
 * Ô nhập giá mỗi người: gõ số tiền (VND tự chèn dấu chấm hàng nghìn) + nút chọn đơn vị VNĐ / USD
 * (mặc định VNĐ). Đổi đơn vị GIỮ NGUYÊN con số đã gõ; kiểm tra khoảng giá do màn gọi (`priceMaxOf`).
 */
export function PriceInput({
  amount,
  currency,
  onChange,
  accessibilityLabel,
  placeholder,
  disabled = false,
  framed = false,
  boxed = false,
  testID,
}: PriceInputProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const label = accessibilityLabel ?? t('Số tiền');
  const text = amount === null ? '' : currency === 'VND' ? formatPriceFull(amount) : String(amount);

  return (
    <View style={[styles.row, framed && styles.framed]}>
      <TextInput
        style={[styles.input, boxed && styles.inputBoxed]}
        value={text}
        onChangeText={(raw) => onChange(parsePriceInput(raw, MAX_DIGITS), currency)}
        placeholder={placeholder ?? t('Nhập số tiền')}
        placeholderTextColor={colors.brand.textOnDarkMuted}
        keyboardType="number-pad"
        editable={!disabled}
        accessibilityLabel={label}
        testID={testID}
      />
      <View style={styles.currencies} accessibilityRole="radiogroup" accessibilityLabel={t('Đơn vị tiền')}>
        {PRICE_CURRENCIES.map((option) => {
          const selected = option === currency;
          return (
            <Pressable
              key={option}
              onPress={() => onChange(amount, option)}
              disabled={disabled}
              hitSlop={Spacing[3]}
              accessibilityRole="radio"
              accessibilityLabel={CURRENCY_LABEL[option]}
              accessibilityState={{ selected, checked: selected, disabled }}
              style={({ pressed }) => [
                styles.currency,
                selected ? styles.currencySelected : styles.currencyIdle,
                pressed && styles.pressed,
              ]}
              testID={testID ? `${testID}-currency-${option}` : undefined}
            >
              <Text style={[styles.currencyText, selected && styles.currencyTextSelected]}>
                {CURRENCY_LABEL[option]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  framed: {
    minHeight: Spacing.pillFieldHeight,
    borderRadius: Radius.field,
    backgroundColor: c.brand.surface,
    paddingLeft: Spacing[5],
    paddingRight: Spacing[2],
  },
  input: {
    flex: 1,
    paddingVertical: Spacing[1],
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.base,
  },
  inputBoxed: {
    ...inlineField(c),
    paddingHorizontal: Spacing[3],
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
    minHeight: 44,
  },
  currencies: {
    flexDirection: 'row',
    gap: Spacing[1],
  },
  currency: {
    minWidth: Spacing[12],
    paddingHorizontal: Spacing[2],
    paddingVertical: Spacing[1],
    borderRadius: Radius.full,
    alignItems: 'center',
  },
  currencyIdle: glassPill(c),
  currencySelected: { ...selectedPill(c), borderRadius: Radius.full },
  currencyText: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.xs,
  },
  currencyTextSelected: {
    color: c.brand.link,
  },
  pressed: {
    opacity: 0.7,
  },
}));

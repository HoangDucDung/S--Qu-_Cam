import React, { useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FundPicture } from '@/components/business/FundPicture';
import { Button } from '@/components/ui/Button';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FundTypeArt } from '@/components/ui/FundTypeArt';
import { GuardedPressable } from '@/components/ui/GuardedPressable';
import { Input } from '@/components/ui/Input';
import { PillAction } from '@/components/ui/PillAction';
import { RoundIconButton } from '@/components/ui/RoundIconButton';
import { ErrorMessage } from '@/constants/errorMessage';
import { FUND_CUSTOM_TYPE_MAX_LENGTH, FUND_DESCRIPTION_MAX_LENGTH, FUND_NAME_MAX_LENGTH } from '@/constants/fieldLimits';
import { FontFamily, Radius, Spacing, Typography, displayLineHeight } from '@/design/tokens';
import { useFundImagePicker } from '@/hooks/business/useFundImagePicker';
import { useConfirmDiscard } from '@/hooks/useConfirmDiscard';
import { FUND_TYPES, deleteBlockMessage, fundTypeName } from '@/lib/format/fund';
import { isFundFormChanged, isFundNameMissing, type FundFormValues } from '@/lib/format/fundForm';
import { t } from '@/lib/i18n';
import type { PickedAsset } from '@/lib/format/validateImageAsset';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/useTheme';
import type { FundDetail } from '@/types/business/Fund';

export interface FundFormProps {
  initialValues: FundFormValues;
  /** Quỹ đang sửa; bỏ trống = tạo quỹ mới */
  fund?: FundDetail;
  isSaving: boolean;
  /** Lỗi lần lưu gần nhất; `isNetwork` → icon mất mạng */
  error?: { title: string; message: string; isNetwork: boolean } | null;
  onBack: () => void;
  /** `allowLeave()` gọi ngay trước khi rời màn, để không bị hỏi "Bỏ thông tin đã nhập?" */
  onSubmit: (values: FundFormValues, form: { isChanged: boolean; allowLeave: () => void }) => void;
  onDelete?: (allowLeave: () => void) => void;
  isDeleting?: boolean;
}

/** Biểu mẫu tạo và sửa quỹ: đầu màn đổi màu theo loại, tên, loại, mô tả, một quy tắc duyệt. Không hỏi hạng mục chi, người giữ tiền. */
export function FundForm({ initialValues, fund, isSaving, error, onBack, onSubmit, onDelete, isDeleting = false }: FundFormProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // Giữ bản lúc mở màn: lưu dở hay quỹ tải lại không được xoá phần đang nhập
  const [initial] = useState(initialValues);
  const [draft, setDraft] = useState(initialValues);
  const [nameError, setNameError] = useState(false);
  const isEditing = !!fund;
  const isTypeLocked = fund?.isTypeLocked ?? false;
  // Loại đã khóa → luôn theo máy chủ, kể cả khi người dùng vừa chọn loại khác
  const values: FundFormValues =
    fund && isTypeLocked ? { ...draft, type: fund.type, customTypeName: fund.customTypeName } : draft;

  const change = (patch: Partial<FundFormValues>) => setDraft((current) => ({ ...current, ...patch }));
  const handlePicked = useCallback(
    (image: PickedAsset) => setDraft((current) => ({ ...current, pickedImage: image, imageUri: image.uri })),
    []
  );
  const { pickImage, errorMessage: imageError } = useFundImagePicker(handlePicked);

  const isChanged = isFundFormChanged(values, initial);
  const { allowLeave } = useConfirmDiscard(isChanged, {
    title: t('Bỏ thông tin đã nhập?'),
    message: isEditing ? t('Các thay đổi của quỹ chưa được lưu.') : t('Quỹ chưa được tạo.'),
    confirmLabel: t('Bỏ và thoát'),
  });

  const handleSubmit = () => {
    if (isFundNameMissing(values)) {
      setNameError(true);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    onSubmit(values, { isChanged, allowLeave });
  };

  const typeName = fundTypeName(values.type, values.customTypeName);
  const submitLabel = error ? t('Thử lại') : isEditing ? t('Lưu thay đổi') : t('Tạo quỹ');

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          testID="fund-form-header"
          style={[styles.header, { paddingTop: insets.top + Spacing[5], backgroundColor: colors.brand.fundType[values.type] }]}
        >
          <View style={[styles.picture, { top: insets.top + (values.imageUri ? 74 : 52) }]}>
            <FundPicture type={values.type} imageUri={values.imageUri} imageSize={104} artSize={138} />
          </View>
          <View style={styles.titleRow}>
            <RoundIconButton icon="chevron-back" label={t('Quay lại')} onPress={onBack} />
            <Text style={styles.title} accessibilityRole="header">
              {isEditing ? t('Sửa quỹ') : t('Tạo quỹ mới')}
            </Text>
          </View>
          <Text style={styles.previewName} numberOfLines={2}>
            {values.name.trim() || t('Quỹ của bạn')}
          </Text>
          <Text style={styles.previewType}>{typeName}</Text>
          <View style={styles.imageActions}>
            <PillAction
              icon="camera-outline"
              label={values.imageUri ? t('Đổi ảnh') : t('Thêm ảnh')}
              onPress={pickImage}
              testID="fund-pick-image"
            />
            {values.imageUri ? (
              <PillAction label={t('Bỏ ảnh')} onPress={() => change({ imageUri: null, pickedImage: null })} />
            ) : null}
          </View>
        </View>

        <View style={styles.sheet}>
          <ErrorBanner message={imageError} testID="fund-image-error" />
          <ErrorBanner
            title={error?.title}
            message={error?.message ?? ''}
            icon={error?.isNetwork ? 'cloud-offline-outline' : undefined}
          />

          <Input
            label={t('Tên quỹ')}
            accessibilityLabel={t('Tên quỹ')}
            placeholder={t('Ví dụ: Đà Lạt tháng 3')}
            value={values.name}
            onChangeText={(name) => {
              change({ name });
              setNameError(false);
            }}
            maxLength={FUND_NAME_MAX_LENGTH}
            showCounter
            error={nameError ? ErrorMessage.fund.nameRequired : undefined}
            containerStyle={styles.field}
            testID="fund-name"
          />

          <View>
            <View style={styles.labelRow}>
              <Text style={styles.label}>{t('Loại quỹ')}</Text>
              {isTypeLocked ? (
                <View style={styles.tag}>
                  <Text style={styles.tagText}>{t('Đã khóa')}</Text>
                </View>
              ) : null}
            </View>
            <View style={styles.types} accessibilityRole="radiogroup" accessibilityLabel={t('Loại quỹ')}>
              {FUND_TYPES.map((type) => {
                const selected = values.type === type;
                return (
                  <GuardedPressable
                    key={type}
                    onPress={() => change({ type })}
                    disabled={isTypeLocked}
                    accessibilityRole="radio"
                    accessibilityLabel={fundTypeName(type)}
                    accessibilityState={{ checked: selected, disabled: isTypeLocked }}
                    testID={`fund-type-${type}`}
                    style={[styles.type, isTypeLocked && !selected && styles.typeLocked]}
                  >
                    <View style={[styles.typeRing, selected && styles.typeRingSelected]}>
                      <View style={[styles.typeArt, { backgroundColor: colors.brand.fundType[type] }]}>
                        <FundTypeArt type={type} size={44} />
                      </View>
                    </View>
                    <Text style={[styles.typeName, selected && styles.typeNameSelected]}>{fundTypeName(type)}</Text>
                  </GuardedPressable>
                );
              })}
            </View>
            {isTypeLocked ? (
              <Note>{t('Quỹ đã có giao dịch nên không đổi được loại. Khoản chờ duyệt, bị từ chối hoặc đã hủy vẫn được tính.')}</Note>
            ) : null}
          </View>

          {values.type === 'other' ? (
            <Input
              label={t('Tên loại quỹ')}
              accessibilityLabel={t('Tên loại quỹ')}
              placeholder={t('Ví dụ: Quỹ từ thiện')}
              hint={t('Bỏ trống thì loại quỹ hiển thị là “Khác”.')}
              value={values.customTypeName}
              onChangeText={(customTypeName) => change({ customTypeName })}
              maxLength={FUND_CUSTOM_TYPE_MAX_LENGTH}
              showCounter
              editable={!isTypeLocked}
              containerStyle={styles.field}
              testID="fund-custom-type"
            />
          ) : null}

          <Input
            label={t('Mô tả (không bắt buộc)')}
            accessibilityLabel={t('Mô tả (không bắt buộc)')}
            placeholder={t('Quỹ dùng để làm gì, góp bao nhiêu')}
            value={values.description}
            onChangeText={(description) => change({ description })}
            maxLength={FUND_DESCRIPTION_MAX_LENGTH}
            showCounter
            multiline
            style={styles.description}
            containerStyle={styles.field}
            testID="fund-description"
          />

          <View style={styles.rules}>
            <Text style={styles.rulesTitle} accessibilityRole="header">
              {t('Quy tắc thu chi')}
            </Text>
            <Text style={styles.body}>{t('Khi thành viên ghi thu chi, có cần bạn duyệt không?')}</Text>
            <View style={styles.options} accessibilityRole="radiogroup">
              {([true, false] as const).map((needed) => {
                const selected = values.requiresApproval === needed;
                const label = needed ? t('Có') : t('Không');
                return (
                  <GuardedPressable
                    key={String(needed)}
                    onPress={() => change({ requiresApproval: needed })}
                    accessibilityRole="radio"
                    accessibilityLabel={label}
                    accessibilityState={{ checked: selected }}
                    testID={needed ? 'fund-approval-yes' : 'fund-approval-no'}
                    style={[styles.option, selected && styles.optionSelected]}
                  >
                    <Ionicons
                      name={needed ? 'checkmark' : 'arrow-forward'}
                      size={22}
                      color={selected ? colors.brand.primary : colors.brand.textOnDark}
                    />
                    <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{label}</Text>
                  </GuardedPressable>
                );
              })}
            </View>
            <Text style={styles.caption} accessibilityLiveRegion="polite">
              {values.requiresApproval
                ? t('Khoản thành viên ghi chỉ có hiệu lực sau khi bạn duyệt. Khoản chờ duyệt hoặc bị từ chối chỉ bạn và người ghi thấy.')
                : t('Khoản thành viên ghi có hiệu lực ngay. Khoản thu cộng vào số dư kể cả khi tiền chưa về. Khoản chi là trả hộ, quỹ nợ người đó và số dư chỉ giảm khi quỹ trả lại tiền.')}
              {isTypeLocked ? ` ${t('Thay đổi chỉ áp dụng cho khoản ghi sau khi lưu.')}` : ''}
            </Text>
          </View>

          {fund?.deleteBlock ? (
            <Note title={t('Quỹ này không xóa được')}>{deleteBlockMessage(fund.deleteBlock)}</Note>
          ) : fund && onDelete ? (
            <Button
              title={t('Xóa quỹ này')}
              variant="ghost"
              icon={<Ionicons name="trash-outline" size={22} color={colors.error} />}
              textStyle={styles.deleteText}
              onPress={() => onDelete(allowLeave)}
              isLoading={isDeleting}
              disabled={isSaving}
              testID="fund-delete"
            />
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, Spacing[5]) }]}>
        <Button
          title={submitLabel}
          onPress={handleSubmit}
          isLoading={isSaving}
          loadingTitle={isEditing ? t('Đang lưu') : t('Đang tạo quỹ')}
          disabled={isDeleting}
          iconRight={
            <Ionicons name={isEditing ? 'checkmark' : 'arrow-forward'} size={22} color={colors.brand.onPrimary} />
          }
          testID="fund-submit"
        />
      </View>
    </KeyboardAvoidingView>
  );
}

/** Ghi chú có ổ khoá: vì sao một việc bị chặn */
function Note({ title, children }: { title?: string; children: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.note}>
      <Ionicons name="lock-closed-outline" size={22} color={colors.brand.textOnDark} />
      <View style={styles.noteTexts}>
        {title ? <Text style={styles.noteTitle}>{title}</Text> : null}
        <Text style={styles.noteText}>{children}</Text>
      </View>
    </View>
  );
}

const PREVIEW_MAX_WIDTH = 215;

const useStyles = makeStyles((c) => ({
  screen: {
    flex: 1,
    backgroundColor: c.brand.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },
  header: {
    overflow: 'hidden',
    minHeight: 236,
    paddingHorizontal: Spacing[5],
    paddingBottom: 54,
  },
  picture: {
    position: 'absolute',
    right: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  title: {
    color: c.brand.onFundType,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.md,
    lineHeight: displayLineHeight(Typography.size.md),
  },
  previewName: {
    maxWidth: PREVIEW_MAX_WIDTH,
    marginTop: Spacing[5],
    color: c.brand.onFundType,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.xl,
    lineHeight: displayLineHeight(Typography.size.xl),
  },
  previewType: {
    maxWidth: PREVIEW_MAX_WIDTH,
    color: c.brand.onFundType,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
  },
  imageActions: {
    flexDirection: 'row',
    gap: Spacing[2],
    marginTop: 14,
  },
  // Thân trắng đè lên đầu màn 30
  sheet: {
    flexGrow: 1,
    marginTop: -30,
    paddingTop: 26,
    paddingHorizontal: Spacing[5],
    paddingBottom: 28,
    gap: 26,
    backgroundColor: c.brand.background,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
  },
  field: {
    marginBottom: 0,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: Spacing[1],
    borderRadius: Radius.full,
    backgroundColor: c.brand.accentSoft,
  },
  tagText: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.xs,
    lineHeight: Typography.lineHeight.xs,
  },
  types: {
    flexDirection: 'row',
    marginTop: Spacing[2],
    marginHorizontal: -Spacing[1],
  },
  type: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing[1],
  },
  typeLocked: {
    opacity: 0.38,
  },
  typeRing: {
    padding: 3,
    borderWidth: 3,
    borderColor: 'transparent',
    borderRadius: 26,
  },
  typeRingSelected: {
    borderColor: c.brand.ink,
  },
  typeArt: {
    width: 54,
    height: 54,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeName: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_500Medium',
    fontSize: Typography.size.xs,
    lineHeight: Typography.lineHeight.xs,
    textAlign: 'center',
  },
  typeNameSelected: {
    fontFamily: 'BeVietnamPro_700Bold',
  },
  description: {
    minHeight: 96,
    paddingVertical: Spacing[4],
    textAlignVertical: 'top',
  },
  rules: {
    gap: 14,
    padding: 18,
    borderRadius: Radius['2xl'],
    backgroundColor: c.brand.surfaceMuted,
  },
  rulesTitle: {
    color: c.brand.textOnDark,
    fontFamily: FontFamily.display,
    fontSize: Typography.size.md,
    lineHeight: displayLineHeight(Typography.size.md),
    marginBottom: -Spacing[2],
  },
  body: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.base,
    lineHeight: Typography.lineHeight.base,
  },
  options: {
    flexDirection: 'row',
    gap: Spacing[2],
  },
  option: {
    flex: 1,
    gap: 10,
    minHeight: 92,
    padding: 14,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: c.brand.border,
    backgroundColor: c.brand.surface,
  },
  optionSelected: {
    borderColor: c.brand.ink,
    backgroundColor: c.brand.ink,
  },
  optionText: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.icon,
    lineHeight: 19,
  },
  optionTextSelected: {
    color: c.brand.onInk,
  },
  caption: {
    color: c.brand.textOnDarkMuted,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm,
  },
  note: {
    flexDirection: 'row',
    gap: 10,
    marginTop: Spacing[2],
  },
  noteTexts: {
    flex: 1,
  },
  noteTitle: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm + 1,
  },
  noteText: {
    color: c.brand.textOnDark,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm + 1,
  },
  deleteText: {
    color: c.error,
  },
  footer: {
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[3],
    borderTopWidth: 1,
    borderTopColor: c.brand.line,
    backgroundColor: c.brand.background,
  },
}));

import type { PickedAsset } from '@/lib/format/validateImageAsset';
import type { FundDetail, FundInput } from '@/types/business/Fund';

export interface FundFormValues extends FundInput {
  /** Ảnh đang hiện (URL của máy chủ hoặc tệp trên máy); null = dùng hình của loại quỹ */
  imageUri: string | null;
  /** Ảnh vừa chọn, chưa gửi lên */
  pickedImage: PickedAsset | null;
}

/** Quỹ mới: chọn sẵn Du lịch và cần duyệt (FR-007, FR-010) */
export const NEW_FUND_VALUES: FundFormValues = {
  name: '',
  type: 'travel',
  customTypeName: '',
  description: '',
  requiresApproval: true,
  imageUri: null,
  pickedImage: null,
};

export function toFundFormValues(fund: FundDetail): FundFormValues {
  const { name, type, customTypeName, description, requiresApproval, imageUrl } = fund;
  return { name, type, customTypeName, description, requiresApproval, imageUri: imageUrl, pickedImage: null };
}

/** Bỏ khoảng trắng thừa; tên loại tự đặt chỉ giữ khi loại là Khác */
export function toFundInput(values: FundInput): FundInput {
  return {
    name: values.name.trim(),
    type: values.type,
    customTypeName: values.type === 'other' ? values.customTypeName.trim() : '',
    description: values.description.trim(),
    requiresApproval: values.requiresApproval,
  };
}

export function isSameFundInput(a: FundInput, b: FundInput): boolean {
  const left = toFundInput(a);
  const right = toFundInput(b);
  return (Object.keys(left) as (keyof FundInput)[]).every((key) => left[key] === right[key]);
}

export function isFundFormChanged(values: FundFormValues, initial: FundFormValues): boolean {
  return !isSameFundInput(values, initial) || values.imageUri !== initial.imageUri;
}

/** Tên chỉ gồm dấu cách = chưa nhập. Độ dài do `maxLength` của ô nhập chặn. */
export function isFundNameMissing(values: FundInput): boolean {
  return values.name.trim().length === 0;
}

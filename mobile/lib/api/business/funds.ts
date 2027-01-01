/**
 * Service: Business — quỹ (/api/Funds). Lỗi ném dưới dạng ApiError, mã ở `ErrorCode.business.fund*`.
 */
import { businessApi } from '@/lib/apiClient';
import { resolveImageMimeType, type PickedAsset } from '@/lib/format/validateImageAsset';
import { uploadFile } from '@/lib/upload/uploadFile';
import type { FundDeleteBlock, FundDetail, FundInput, FundSummary, FundType } from '@/types/business/Fund';

/** Số của `FundType` ở máy chủ. Swagger chỉ ghi 1–5, không ghi tên → theo thứ tự trong đặc tả */
const TYPE_CODES: Readonly<Record<FundType, number>> = { travel: 1, club: 2, family: 3, class: 4, other: 5 };
/** Số của `FundDeleteBlockReason`: 0 = xóa được */
const DELETE_BLOCKS: Readonly<Record<number, FundDeleteBlock>> = { 1: 'hasTransactions', 2: 'hasOtherMembers' };

interface FundSummaryDto {
  id: string;
  name: string | null;
  type: number;
  customTypeName: string | null;
  imageUrl: string | null;
  balance: number;
  isOwner: boolean;
}

interface FundDetailDto extends FundSummaryDto {
  description: string | null;
  requiresApproval: boolean;
  totalIncome: number;
  totalExpense: number;
  memberCount: number;
  ownerName: string | null;
  isTypeLocked: boolean;
  deleteBlockReason: number;
}

function toFundType(code: number): FundType {
  return (Object.keys(TYPE_CODES) as FundType[]).find((type) => TYPE_CODES[type] === code) ?? 'other';
}

function toFundSummary(dto: FundSummaryDto): FundSummary {
  return {
    id: dto.id,
    name: dto.name ?? '',
    type: toFundType(dto.type),
    customTypeName: dto.customTypeName ?? '',
    imageUrl: dto.imageUrl || null,
    balance: dto.balance,
    isOwner: dto.isOwner,
  };
}

function toFundDetail(dto: FundDetailDto): FundDetail {
  return {
    ...toFundSummary(dto),
    description: dto.description ?? '',
    requiresApproval: dto.requiresApproval,
    totalIncome: dto.totalIncome,
    totalExpense: dto.totalExpense,
    memberCount: dto.memberCount,
    ownerName: dto.ownerName ?? '',
    isTypeLocked: dto.isTypeLocked,
    deleteBlock: DELETE_BLOCKS[dto.deleteBlockReason] ?? null,
  };
}

function toBody(input: FundInput) {
  return {
    name: input.name,
    type: TYPE_CODES[input.type],
    customTypeName: input.customTypeName || null,
    description: input.description || null,
    requiresApproval: input.requiresApproval,
  };
}

/** Các quỹ tôi đang tham gia, mới tham gia trước */
export async function fetchFunds(): Promise<FundSummary[]> {
  return (await businessApi.get<FundSummaryDto[]>('/Funds')).map(toFundSummary);
}

/** @throws ApiError(404) — 3132 sai mã, đã xóa hoặc không phải thành viên */
export async function fetchFund(id: string): Promise<FundDetail> {
  return toFundDetail(await businessApi.get<FundDetailDto>(`/Funds/${id}`));
}

/**
 * Tạo quỹ. Gửi lại cùng `requestId` → máy chủ trả quỹ đã tạo, không ghi đè.
 *
 * @throws ApiError(409) — 3137 `requestId` không dùng được nữa → sinh mã mới
 */
export async function createFund(input: FundInput, requestId: string): Promise<FundDetail> {
  return toFundDetail(await businessApi.post<FundDetailDto>('/Funds', { requestId, ...toBody(input) }));
}

/** @throws ApiError — 3132 không thấy quỹ · 3133 không phải chủ quỹ · 3134 loại quỹ đã khóa (không lưu gì) */
export async function updateFund(id: string, input: FundInput): Promise<FundDetail> {
  return toFundDetail(await businessApi.put<FundDetailDto>(`/Funds/${id}`, toBody(input)));
}

/** @throws ApiError — 3132 · 3133 · 3135 đã có giao dịch · 3136 đã có người khác */
export async function deleteFund(id: string): Promise<void> {
  await businessApi.delete(`/Funds/${id}`);
}

/** @throws ApiError(422) — 3006 sai định dạng · 3007 quá 10 MB · 3011 không có tệp */
export async function uploadFundImage(id: string, image: PickedAsset): Promise<FundDetail> {
  const mimeType = resolveImageMimeType(image) ?? 'image/jpeg';
  const form = new FormData();
  form.append('Image', uploadFile(image.uri, `fund.${mimeType.split('/')[1]}`, mimeType));
  return toFundDetail(await businessApi.put<FundDetailDto>(`/Funds/${id}/image`, form));
}

export async function removeFundImage(id: string): Promise<FundDetail> {
  return toFundDetail(await businessApi.delete<FundDetailDto>(`/Funds/${id}/image`));
}

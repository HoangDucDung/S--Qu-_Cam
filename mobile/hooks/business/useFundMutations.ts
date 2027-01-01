import { useRef } from 'react';
import { randomUUID } from 'expo-crypto';
import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { ErrorCode } from '@/constants/errorCode';
import { createFund, deleteFund, removeFundImage, updateFund, uploadFundImage } from '@/lib/api/business/funds';
import { hasErrorCode } from '@/lib/errors/resolveErrorMessage';
import { isSameFundInput, toFundInput, type FundFormValues } from '@/lib/format/fundForm';
import type { FundDetail, FundSummary } from '@/types/business/Fund';
import { FUND_KEYS } from './fundKeys';

export interface SavedFund {
  fund: FundDetail;
  /** Thông tin quỹ đã lưu nhưng ảnh thì chưa; null = ảnh cũng xong */
  imageError: unknown;
}

function storeFund(queryClient: QueryClient, fund: FundDetail) {
  queryClient.setQueryData(FUND_KEYS.detail(fund.id), fund);
  void queryClient.invalidateQueries({ queryKey: FUND_KEYS.list });
}

/** Ảnh gửi sau thông tin quỹ. Lỗi ảnh không làm mất phần đã lưu → trả kèm, không ném */
async function saveImage(fund: FundDetail, values: FundFormValues): Promise<SavedFund> {
  try {
    if (values.pickedImage) return { fund: await uploadFundImage(fund.id, values.pickedImage), imageError: null };
    if (!values.imageUri && fund.imageUrl) return { fund: await removeFundImage(fund.id), imageError: null };
    return { fund, imageError: null };
  } catch (imageError) {
    return { fund, imageError };
  }
}

/** Tạo quỹ. Một lần mở màn dùng một `requestId` → bấm lại hay thử lại sau khi mất mạng chỉ ra một quỹ */
export function useCreateFund() {
  const queryClient = useQueryClient();
  const requestId = useRef<string | null>(null);
  return useMutation({
    mutationFn: async (values: FundFormValues) => {
      requestId.current ??= randomUUID();
      const input = toFundInput(values);
      let fund = await createFund(input, requestId.current);
      // Lần gửi trước đã tới máy chủ mà app không nhận được trả lời, rồi người dùng sửa tiếp → đưa quỹ về đúng bản đang hiện
      if (!isSameFundInput(fund, input)) fund = await updateFund(fund.id, input);
      return saveImage(fund, values);
    },
    onSuccess: ({ fund }) => storeFund(queryClient, fund),
    onError: (error) => {
      if (hasErrorCode(error, ErrorCode.business.fundCreateConflict)) requestId.current = null;
    },
  });
}

export function useUpdateFund(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: FundFormValues) => saveImage(await updateFund(id, toFundInput(values)), values),
    onSuccess: ({ fund }) => storeFund(queryClient, fund),
    // Loại vừa bị khóa, không còn là chủ quỹ… → lấy lại tình trạng mới nhất
    onError: () => queryClient.invalidateQueries({ queryKey: FUND_KEYS.detail(id) }),
  });
}

export function useDeleteFund(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      try {
        await deleteFund(id);
      } catch (error) {
        // Không còn quỹ này = đã xóa xong từ lần trước
        if (!hasErrorCode(error, ErrorCode.business.fundNotFound)) throw error;
      }
    },
    onSuccess: () => {
      queryClient.setQueryData<FundSummary[]>(FUND_KEYS.list, (funds) => funds?.filter((fund) => fund.id !== id));
      void queryClient.invalidateQueries({ queryKey: FUND_KEYS.list });
    },
    onError: () => queryClient.invalidateQueries({ queryKey: FUND_KEYS.detail(id) }),
  });
}

import { useQuery } from '@tanstack/react-query';
import { fetchFund, fetchFunds } from '@/lib/api/business/funds';
import { FUND_KEYS } from './fundKeys';

/** Các quỹ tôi đang tham gia */
export function useFunds() {
  return useQuery({ queryKey: FUND_KEYS.list, queryFn: fetchFunds });
}

/** Chi tiết một quỹ. Luôn tải lại khi mở màn: người khác có thể vừa vào quỹ hoặc ghi khoản đầu tiên */
export function useFund(id: string) {
  return useQuery({ queryKey: FUND_KEYS.detail(id), queryFn: () => fetchFund(id), enabled: !!id });
}

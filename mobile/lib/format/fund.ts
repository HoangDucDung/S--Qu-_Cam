import { formatPriceFull } from '@/lib/format/formatPrice';
import { t, tk } from '@/lib/i18n';
import type { FundDeleteBlock, FundSummary, FundType } from '@/types/business/Fund';

const TYPE_NAMES: Readonly<Record<FundType, string>> = {
  travel: tk('Du lịch'),
  club: tk('Câu lạc bộ'),
  family: tk('Gia đình'),
  class: tk('Lớp'),
  other: tk('Khác'),
};

/** Thứ tự hiện khi chọn loại; loại đầu được chọn sẵn khi tạo quỹ */
export const FUND_TYPES = Object.keys(TYPE_NAMES) as readonly FundType[];

/** Tên loại theo ngôn ngữ đang chọn; loại Khác có tên tự đặt → dùng tên đó */
export function fundTypeName(type: FundType, customTypeName = ''): string {
  return (type === 'other' && customTypeName.trim()) || t(TYPE_NAMES[type]);
}

/** 1500000 → "1.500.000 đ", âm → "- 300.000 đ" */
export function formatMoney(amount: number): string {
  return `${amount < 0 ? '- ' : ''}${formatPriceFull(Math.abs(amount))} đ`;
}

export function fundRoleName(fund: Pick<FundSummary, 'isOwner'>): string {
  return fund.isOwner ? t('Chủ quỹ') : t('Thành viên');
}

/** Lý do chưa xóa được quỹ (FR-018) */
export function deleteBlockMessage(block: FundDeleteBlock): string {
  return block === 'hasTransactions'
    ? t('Quỹ đã có giao dịch. Khoản chờ duyệt, bị từ chối hoặc đã hủy vẫn được tính.')
    : t('Đã có người khác tham gia quỹ.');
}

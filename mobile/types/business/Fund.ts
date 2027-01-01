/** Loại quỹ — quyết định hình, màu nền và (sau này) hạng mục chi */
export type FundType = 'travel' | 'club' | 'family' | 'class' | 'other';

/** Vì sao chưa xóa được quỹ; null = xóa được */
export type FundDeleteBlock = 'hasTransactions' | 'hasOtherMembers';

/** Một quỹ trong danh sách */
export interface FundSummary {
  id: string;
  name: string;
  type: FundType;
  /** Tên loại tự đặt, chỉ khi `type = 'other'`; rỗng = không đặt */
  customTypeName: string;
  imageUrl: string | null;
  balance: number;
  isOwner: boolean;
}

export interface FundDetail extends FundSummary {
  description: string;
  /** Khoản thành viên ghi có cần chủ quỹ duyệt không */
  requiresApproval: boolean;
  totalIncome: number;
  totalExpense: number;
  memberCount: number;
  ownerName: string;
  /** Đã từng có giao dịch → không đổi được loại và tên loại */
  isTypeLocked: boolean;
  deleteBlock: FundDeleteBlock | null;
}

/** Thông tin gửi lên khi tạo / sửa (ảnh gửi riêng) */
export interface FundInput {
  name: string;
  type: FundType;
  customTypeName: string;
  description: string;
  requiresApproval: boolean;
}

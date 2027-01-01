export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  isPublic: boolean;
  email: string;
  createdAt: string;
  /** Đã có mật khẩu chưa — tài khoản Google chưa đặt → false (màn Đổi mật khẩu không hỏi mật khẩu hiện tại) */
  hasPassword?: boolean;
  /**
   * Số di động `0xxxxxxxxx` (null = chưa cập nhật) — để sau này lấy lại mật khẩu / đăng nhập bằng số điện thoại.
   * Tuỳ chọn vì user dựng từ response đăng nhập (authStore) không có.
   */
  phoneNumber?: string | null;
  /** Phiên bản văn bản pháp lý hiện hành do máy chủ quyết định. Thiếu = máy chủ cũ / user dựng từ đăng nhập */
  legalVersion?: string;
  /** Phiên bản người dùng đã đồng ý gần nhất; null = chưa đồng ý → hiện màn đồng ý */
  legalAcceptedVersion?: string | null;
}

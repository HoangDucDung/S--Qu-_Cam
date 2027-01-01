import type { AuthProvider } from '@/types/auths/AuthProvider';

export interface UserProfile {
  id: string;
  /** Mã do máy chủ sinh — KHÔNG hiện cho người dùng */
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  isPublic: boolean;
  /** Rỗng khi Apple không gửi email — hiện qua `accountEmailLabel` */
  email: string;
  createdAt: string;
  /** Các cách đăng nhập đã nối. Thiếu = máy chủ chưa hỗ trợ → không hiện nhãn */
  loginProviders?: AuthProvider[];
  /**
   * Số di động `0xxxxxxxxx` (null = chưa cập nhật) — để người trong quỹ liên hệ.
   * Tuỳ chọn vì user dựng từ response đăng nhập (authStore) không có.
   */
  phoneNumber?: string | null;
  /** Phiên bản văn bản pháp lý hiện hành do máy chủ quyết định. Thiếu = máy chủ cũ / user dựng từ đăng nhập */
  legalVersion?: string;
  /** Phiên bản người dùng đã đồng ý gần nhất; null = chưa đồng ý → hiện màn đồng ý */
  legalAcceptedVersion?: string | null;
}

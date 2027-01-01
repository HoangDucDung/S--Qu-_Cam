/** Phản hồi của `login/*`, `register/*` (`AuthResponseDto` của Auth API) */
export interface AuthResponse {
  /** Rỗng khi `requiresRegistration` */
  accessToken: string;
  refreshToken: string;
  userId: string;
  /** Có thể rỗng */
  fullName: string;
  /** Có thể rỗng (Apple không gửi email) */
  email: string;
  /** true → chưa có tài khoản, máy chủ chưa tạo gì; app hỏi tên + điều khoản rồi gọi `register/*` */
  requiresRegistration: boolean;
  /** Phiên bản điều khoản hiện hành — chỉ có khi `requiresRegistration` */
  legalVersion?: string | null;
  roles: string[];
}

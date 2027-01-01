/** Phản hồi của `login/*` và `refresh-token` (`AuthResponseDto` của Auth API) */
export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  userId: string;
  /** Tên hiển thị; tài khoản mới không có tên từ nhà cung cấp là "Thành viên mới" */
  fullName: string;
  /** Có thể rỗng (Apple không gửi email) */
  email: string;
  /** true → chính lần đăng nhập này vừa tạo tài khoản; app báo "tài khoản mới". Máy chủ cũ không gửi → coi là false */
  isNewAccount?: boolean;
  roles: string[];
}

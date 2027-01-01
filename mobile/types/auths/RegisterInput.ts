export interface RegisterInput {
  email: string;
  password: string;
  /** Không bắt buộc — bỏ trống thì máy chủ lấy phần trước @ của email */
  fullName?: string;
  /** Không gửi → máy chủ dùng email làm tên người dùng */
  userName?: string;
  /** Phiên bản điều khoản đồng ý ở dòng đồng ý màn Đăng ký — `LEGAL_VERSION` */
  acceptedLegalVersion?: string;
}

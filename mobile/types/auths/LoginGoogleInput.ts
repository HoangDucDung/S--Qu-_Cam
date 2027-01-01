export interface LoginGoogleInput {
  token: string;
  /** Phiên bản điều khoản đồng ý — máy chủ chỉ lưu khi tạo tài khoản Google mới */
  acceptedLegalVersion?: string;
}

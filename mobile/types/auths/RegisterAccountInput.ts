/** Điều người dùng xác nhận khi tạo tài khoản */
export interface RegisterAccountInput {
  fullName: string;
  /** Phiên bản điều khoản người dùng vừa đồng ý — lấy từ `AuthResponse.legalVersion` */
  acceptedLegalVersion: string;
}

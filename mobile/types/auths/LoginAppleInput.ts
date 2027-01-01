export interface LoginAppleInput {
  /** Identity token (JWT) Apple trả về sau khi đăng nhập */
  identityToken: string;
  /** Nonce gốc app tạo; Apple nhận bản băm SHA-256 (hex), máy chủ băm lại để so */
  nonce: string;
  /** Họ tên — Apple chỉ trả ở lần đầu người dùng cho phép; máy chủ chỉ dùng khi tạo tài khoản mới */
  fullName?: string | null;
  /** Phiên bản điều khoản đồng ý — máy chủ chỉ lưu khi tạo tài khoản Apple mới */
  acceptedLegalVersion?: string;
}

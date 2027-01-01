export interface LoginAppleInput {
  /** Identity token (JWT) Apple trả về */
  identityToken: string;
  /** Nonce gốc app tạo; Apple nhận bản băm SHA-256 (hex), máy chủ băm lại để so */
  nonce: string;
  /** Tên Apple đưa ở lần cấp quyền đầu; máy chủ chỉ dùng khi tạo tài khoản. null / rỗng → không gửi */
  fullName?: string | null;
}

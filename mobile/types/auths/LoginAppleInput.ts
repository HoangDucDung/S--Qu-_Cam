export interface LoginAppleInput {
  /** Identity token (JWT) Apple trả về */
  identityToken: string;
  /** Nonce gốc app tạo; Apple nhận bản băm SHA-256 (hex), máy chủ băm lại để so */
  nonce: string;
}

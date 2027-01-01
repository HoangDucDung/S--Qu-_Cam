export interface GoogleCredential {
  provider: 'google';
  /** ID token của Google */
  token: string;
}

export interface AppleCredential {
  provider: 'apple';
  identityToken: string;
  /** Nonce gốc app tạo; Apple nhận bản băm SHA-256 (hex), máy chủ băm lại để so */
  nonce: string;
  /** Họ tên — Apple chỉ trả ở lần đầu người dùng cho phép */
  fullName: string | null;
}

/** Bằng chứng đăng nhập từ nhà cung cấp. Không ghi log, không lưu xuống máy, không đưa vào tham số route. */
export type ProviderCredential = GoogleCredential | AppleCredential;

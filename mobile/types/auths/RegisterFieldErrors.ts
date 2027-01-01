export interface RegisterFieldErrors {
  email: string;
  password: string;
  /** Không bắt buộc — chỉ báo lỗi khi quá dài */
  fullName: string;
}

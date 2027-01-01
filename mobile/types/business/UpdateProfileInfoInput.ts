/** Body của `PUT /User` — màn Hồ sơ → "Thông tin chung" */
export interface UpdateProfileInfoInput {
  /** Họ và tên đầy đủ (một ô) */
  fullName: string;
  /** Số di động đã chuẩn hoá `0xxxxxxxxx`; null = xoá số */
  phoneNumber: string | null;
}

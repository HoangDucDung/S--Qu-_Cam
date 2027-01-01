export interface ChangePasswordInput {
  /** null khi tài khoản chưa có mật khẩu (Google) — đặt mật khẩu lần đầu */
  currentPassword: string | null;
  newPassword: string;
}

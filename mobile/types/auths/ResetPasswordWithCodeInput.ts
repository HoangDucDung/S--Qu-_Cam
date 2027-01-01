/** Xác nhận mã quên mật khẩu — đúng thì máy chủ gửi mật khẩu mới qua email */
export interface ResetPasswordWithCodeInput {
  email: string;
  code: string;
}

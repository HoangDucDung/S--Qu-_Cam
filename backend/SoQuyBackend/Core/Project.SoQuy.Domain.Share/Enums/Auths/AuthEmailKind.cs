namespace Project.SoQuy.Domain.Share.Enums.Auths
{
    /// <summary>
    /// Loại email chứa mã xác thực — quyết định tiêu đề, câu dẫn, câu cảnh báo (<c>AuthEmailConstants</c>)
    /// </summary>
    public enum AuthEmailKind
    {
        /// <summary>Đăng ký — xác thực email (lỗi gửi không chặn đăng ký)</summary>
        VerifyEmail,

        /// <summary>Gửi lại mã xác thực email</summary>
        ResendVerification,

        /// <summary>Mã đăng nhập khi tài khoản bật 2 lớp</summary>
        LoginTwoFactor,

        /// <summary>Mã xác nhận bật xác thực 2 lớp</summary>
        EnableTwoFactor,

        /// <summary>Mã đặt lại mật khẩu khi quên mật khẩu</summary>
        ResetPasswordCode,
    }
}

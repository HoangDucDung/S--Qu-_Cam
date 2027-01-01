namespace Project.SoQuy.Domain.Share.Constants.Auths
{
    /// <summary>
    /// Hằng của luồng quên mật khẩu: mã OTP mục đích riêng, giới hạn nhập sai, mật khẩu ngẫu nhiên.
    /// </summary>
    public static class PasswordResetConstants
    {
        /// <summary>Provider sinh mã — "Email" của Identity (TOTP 6 số, bước 3 phút)</summary>
        public const string CodeProvider = "Email";

        /// <summary>Mục đích mã — tách khỏi mã 2FA / xác thực email (mã loại này không dùng được cho loại kia)</summary>
        public const string CodePurpose = "SoQuyPasswordResetCode";

        /// <summary>Nhập sai tới lần này → huỷ mã đang hiệu lực (đổi security stamp)</summary>
        public const int MaxFailedAttempts = 5;

        /// <summary>Bộ đếm nhập sai lưu ở AspNetUserTokens (LoginProvider)</summary>
        public const string AttemptsLoginProvider = "SoQuy";

        /// <summary>Bộ đếm nhập sai lưu ở AspNetUserTokens (Name)</summary>
        public const string AttemptsTokenName = "PasswordResetFailedAttempts";

        /// <summary>Độ dài mật khẩu ngẫu nhiên gửi qua email</summary>
        public const int TemporaryPasswordLength = 10;

        /// <summary>Chữ hoa dùng trong mật khẩu ngẫu nhiên — bỏ I, L, O dễ nhầm</summary>
        public const string Uppercase = "ABCDEFGHJKMNPQRSTUVWXYZ";

        /// <summary>Chữ thường dùng trong mật khẩu ngẫu nhiên — bỏ l, o dễ nhầm</summary>
        public const string Lowercase = "abcdefghijkmnpqrstuvwxyz";

        /// <summary>Chữ số dùng trong mật khẩu ngẫu nhiên — bỏ 0, 1 dễ nhầm</summary>
        public const string Digits = "23456789";
    }
}

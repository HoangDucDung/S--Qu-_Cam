namespace Project.SoQuy.Domain.Share.Config
{
    /// <summary>
    /// Quy tắc đọc cấu hình hộp thư dự án — dùng chung cho <c>EmailConfig</c> và bản gửi mail
    /// </summary>
    public static class EmailConfigRules
    {
        /// <summary>Thời gian chờ mặc định khi cấu hình không hợp lệ (giây)</summary>
        public const int DefaultTimeoutSeconds = 10;

        /// <summary>Đủ máy chủ, tài khoản, mật khẩu (không rỗng / khoảng trắng) để gửi thật</summary>
        public static bool IsConfigured(string? host, string? user, string? pass) =>
            !string.IsNullOrWhiteSpace(host) && !string.IsNullOrWhiteSpace(user) && !string.IsNullOrWhiteSpace(pass);

        /// <summary>Thời gian chờ hiệu lực: ≤ 0 → <see cref="DefaultTimeoutSeconds"/></summary>
        public static int EffectiveTimeoutSeconds(int configured) =>
            configured > 0 ? configured : DefaultTimeoutSeconds;

        /// <summary>Địa chỉ người gửi hiệu lực: <paramref name="fromEmail"/> rỗng → tài khoản SMTP</summary>
        public static string EffectiveFromEmail(string? fromEmail, string smtpUser) =>
            string.IsNullOrWhiteSpace(fromEmail) ? smtpUser : fromEmail.Trim();
    }
}

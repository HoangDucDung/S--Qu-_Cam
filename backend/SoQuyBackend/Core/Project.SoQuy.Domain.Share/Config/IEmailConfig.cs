namespace Project.SoQuy.Domain.Share.Config
{
    /// <summary>
    /// Interface cấu hình Email cho Layer Domain dùng chung
    /// </summary>
    public interface IEmailConfig
    {
        /// <summary>Máy chủ SMTP gửi mail (mã OTP xác thực email, mã 2FA)</summary>
        string SmtpHost { get; }

        /// <summary>Cổng SMTP</summary>
        int SmtpPort { get; }

        /// <summary>Tài khoản đăng nhập SMTP</summary>
        string SmtpUser { get; }

        /// <summary>Mật khẩu / app password SMTP — KHÔNG commit giá trị thật</summary>
        string SmtpPass { get; }

        /// <summary>Địa chỉ người gửi hiển thị trong mail; rỗng → dùng <see cref="SmtpUser"/> (Gmail luôn gửi bằng tài khoản đăng nhập)</summary>
        string FromEmail { get; }

        /// <summary>Tên người gửi hiển thị trong mail ("Sổ Quỹ")</summary>
        string FromName { get; }

        /// <summary>Giới hạn tổng thời gian một lần gửi (kết nối + đăng nhập + gửi), giây; ≤ 0 → 10</summary>
        int TimeoutSeconds { get; }

        /// <summary>
        /// Đã đủ máy chủ, tài khoản, mật khẩu để gửi thật chưa. Chưa đủ ở Development → mã chỉ ghi log
        /// <c>[DEV EMAIL]</c>; ở môi trường khác → mỗi lần gửi báo lỗi 1021.
        /// </summary>
        bool IsConfigured { get; }
    }
}

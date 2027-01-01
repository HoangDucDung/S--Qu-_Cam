namespace Project.SoQuy.Domain.Models.Integrations.Google
{
    /// <summary>
    /// Thông tin người dùng đọc từ ID token Google ĐÃ kiểm chữ ký, iss, aud và hạn. Chỉ lấy tên và email.
    /// </summary>
    public class GoogleUserInfo
    {
        /// <summary>Mã định danh tài khoản Google (<c>sub</c>) — không đổi khi người dùng đổi email</summary>
        public string Sub { get; set; } = string.Empty;

        /// <summary>Email của tài khoản Google</summary>
        public string? Email { get; set; }

        /// <summary>Google đã xác minh email (<c>email_verified</c>)</summary>
        public bool EmailVerified { get; set; }

        /// <summary>Tên hiển thị</summary>
        public string? Name { get; set; }
    }
}

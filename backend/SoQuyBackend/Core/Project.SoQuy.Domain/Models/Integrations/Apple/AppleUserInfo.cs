namespace Project.SoQuy.Domain.Models.Integrations.Apple
{
    /// <summary>
    /// Thông tin người dùng đọc từ identity token Apple ĐÃ kiểm chữ ký, iss, aud, hạn và nonce.
    /// Apple không có tên / ảnh trong token — tên chỉ do app gửi kèm ở lần đăng nhập đầu tiên.
    /// </summary>
    public class AppleUserInfo
    {
        /// <summary>Mã định danh người dùng Apple (<c>sub</c>) — cố định với mỗi team phát triển, không đổi</summary>
        public string Sub { get; set; } = string.Empty;

        /// <summary>Email (có thể là email chuyển tiếp <c>@privaterelay.appleid.com</c> nếu người dùng chọn ẩn email)</summary>
        public string? Email { get; set; }

        /// <summary>Apple đã xác minh email (<c>email_verified</c>)</summary>
        public bool EmailVerified { get; set; }

        /// <summary>Email là địa chỉ chuyển tiếp ẩn danh của Apple (<c>is_private_email</c>)</summary>
        public bool IsPrivateEmail { get; set; }
    }
}

using Project.SoQuy.Domain.Share.Enums.Auths;

namespace Project.SoQuy.Domain.Models.Auths
{
    /// <summary>
    /// Danh tính Google / Apple đọc từ ID token đã kiểm — dữ liệu duy nhất dùng để tìm hoặc tạo tài khoản
    /// </summary>
    public class ExternalIdentity
    {
        /// <summary>Nhà cung cấp (Google hoặc Apple)</summary>
        public ProviderLogin Provider { get; set; }

        /// <summary><c>sub</c> trong ID token — không đổi khi người dùng đổi email</summary>
        public string Subject { get; set; } = string.Empty;

        /// <summary>Email ĐÃ được nhà cung cấp xác minh; <c>null</c> khi không có hoặc chưa xác minh</summary>
        public string? VerifiedEmail { get; set; }

        /// <summary>Tên gợi ý cho bước xác nhận; rỗng khi nhà cung cấp không trả</summary>
        public string Name { get; set; } = string.Empty;
    }
}

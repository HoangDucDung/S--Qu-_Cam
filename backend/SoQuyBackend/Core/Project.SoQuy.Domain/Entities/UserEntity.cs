using Project.SoQuy.Extension;
using Microsoft.AspNetCore.Identity;

namespace Project.SoQuy.Domain.Entities
{
    /// <summary>
    /// User entity kế thừa IdentityUser, bổ sung thông tin tùy chỉnh
    /// </summary>
    public class UserEntity : IdentityUser<Guid>
    {
        /// <summary>
        /// Danh sách Role của User (Sử dụng entity IdentityUserRole của Identity)
        /// </summary>
        public virtual ICollection<IdentityUserRole<Guid>> UserRoles { get; set; } = [];

        /// <summary>
        /// Họ và tên đầy đủ
        /// </summary>
        public string FullName { get; set; } = string.Empty;

        /// <summary>
        /// Đường dẫn ảnh đại diện
        /// </summary>
        public string? AvatarUrl { get; set; }

        /// <summary>
        /// Khoá tệp ảnh đại diện người dùng TỰ tải lên (<c>avatars/&lt;userId&gt;/&lt;tệp&gt;</c>).
        /// Null = chưa tải lên. Tài khoản Google cũ có thể còn <see cref="AvatarUrl"/> là URL ngoài; không còn lấy ảnh Google nữa.
        /// </summary>
        public string? AvatarStoredFileName { get; set; }

        /// <summary>
        /// Ngày tạo tài khoản
        /// </summary>
        public DateTime CreatedAt { get; set; } = GenerateExtentions.Now;

        /// <summary>
        /// Ngày cập nhật thông tin gần nhất
        /// </summary>
        public DateTime? UpdatedAt { get; set; }

        /// <summary>
        /// Phiên bản văn bản pháp lý người dùng đã đồng ý gần nhất. Null = chưa đồng ý (gồm tài khoản cũ).
        /// </summary>
        public string? LegalAcceptedVersion { get; set; }

        /// <summary>
        /// Thời điểm đồng ý <see cref="LegalAcceptedVersion"/> — giờ máy chủ (UTC), không lấy từ app
        /// </summary>
        public DateTime? LegalAcceptedAt { get; set; }
    }
}

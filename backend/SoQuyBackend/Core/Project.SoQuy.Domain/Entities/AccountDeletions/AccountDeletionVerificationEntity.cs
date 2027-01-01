using Project.SoQuy.Domain.Entities.Base;
using Project.SoQuy.Domain.Share.Enums.AccountDeletions;
using Project.SoQuy.Domain.Share.Enums.Auths;

namespace Project.SoQuy.Domain.Entities.AccountDeletions
{
    /// <summary>
    /// Một lần đăng nhập lại thành công với một nhà cung cấp. Trước xác nhận cuối là bằng chứng danh tính; sau đó là nơi giữ token để ngắt
    /// quyền khi xóa hẳn. Không có khóa ngoại tới tài khoản vì sống lâu hơn dòng tài khoản.
    /// </summary>
    public class AccountDeletionVerificationEntity : BaseEntity
    {
        /// <summary>
        /// Tài khoản khớp nhà cung cấp và <c>sub</c>
        /// </summary>
        public Guid UserId { get; set; }

        /// <summary>
        /// SHA-256 (hex) của <c>verificationToken</c>. Không lưu token gốc
        /// </summary>
        public string TokenHash { get; set; } = string.Empty;

        /// <summary>
        /// Nơi đã cấp; chỉ dùng được ở đúng nơi đó
        /// </summary>
        public AccountDeletionSource Source { get; set; }

        /// <summary>
        /// Google hoặc Apple
        /// </summary>
        public ProviderLogin Provider { get; set; }

        /// <summary>
        /// <c>client_id</c> đã dùng khi cấp mã; thu hồi phải dùng đúng giá trị này
        /// </summary>
        public string ClientId { get; set; } = string.Empty;

        /// <summary>
        /// Refresh token đã mã hóa. Null = nhà cung cấp không trả, người dùng phải tự ngắt
        /// </summary>
        public string? ProviderToken { get; set; }

        /// <summary>
        /// Hạn dùng, UTC. Chỉ áp dụng khi <see cref="RequestId"/> là null
        /// </summary>
        public DateTime ExpiresAt { get; set; }

        /// <summary>
        /// Yêu cầu xóa đã dùng lần xác nhận này
        /// </summary>
        public Guid? RequestId { get; set; }
    }
}

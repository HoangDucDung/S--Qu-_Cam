namespace Project.SoQuy.Domain.Entities.Auths
{
    /// <summary>
    /// Refresh token của người dùng. Các dòng cùng <see cref="SessionId"/> là một phiên: một lần đăng nhập trên một máy.
    /// </summary>
    public class RefreshTokenEntity
    {
        /// <summary>
        /// Khóa chính
        /// </summary>
        public Guid Id { get; set; }

        /// <summary>
        /// FK tham chiếu đến AspNetUsers
        /// </summary>
        public Guid UserId { get; set; }

        /// <summary>
        /// Phiên đăng nhập — sinh khi đăng nhập, giữ nguyên qua các lần làm mới. Là claim <c>sid</c> của access token
        /// </summary>
        public Guid SessionId { get; set; }

        /// <summary>
        /// Giá trị refresh token (random 64 bytes → Base64Url, unique)
        /// </summary>
        public string RefreshToken { get; set; } = string.Empty;

        /// <summary>
        /// AccessToken đi kèm — dùng để pair validation
        /// </summary>
        public string AccessToken { get; set; } = string.Empty;

        /// <summary>
        /// Thời điểm hết hạn (CreatedAt + <c>AuthConfig:RefreshTokenTime</c> giây, mặc định 10 năm)
        /// </summary>
        public DateTime ExpiresAt { get; set; }

        /// <summary>
        /// Thời điểm tạo
        /// </summary>
        public DateTime CreatedAt { get; set; }

        /// <summary>
        /// true nếu đã dùng hoặc bị thu hồi
        /// </summary>
        public bool IsRevoked { get; set; }

        /// <summary>
        /// Token thay thế khi làm mới — null = chưa bị thay (đang dùng, hoặc bị thu hồi khi đăng xuất)
        /// </summary>
        public Guid? ReplacedByTokenId { get; set; }

        /// <summary>
        /// Tên thiết bị gửi request (dùng để trace)
        /// </summary>
        public string? DeviceName { get; set; }

        /// <summary>
        /// Navigation property đến User
        /// </summary>
        public UserEntity User { get; set; } = null!;
    }
}

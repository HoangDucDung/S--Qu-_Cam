namespace Project.SoQuy.Domain.Entities.Auths
{
    /// <summary>
    /// Entity lưu trữ Refresh Token của người dùng, hỗ trợ Token Rotation và Reuse Attack Detection.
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
        /// Giá trị refresh token (random 64 bytes → Base64Url, unique)
        /// </summary>
        public string RefreshToken { get; set; } = string.Empty;

        /// <summary>
        /// AccessToken đi kèm — dùng để pair validation
        /// </summary>
        public string AccessToken { get; set; } = string.Empty;

        /// <summary>
        /// Thời điểm hết hạn (CreatedAt + <c>AuthConfig:RefreshTokenTime</c> giây, mặc định 30 ngày)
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
        /// Tên thiết bị gửi request (dùng để trace)
        /// </summary>
        public string? DeviceName { get; set; }

        /// <summary>
        /// Navigation property đến User
        /// </summary>
        public UserEntity User { get; set; } = null!;
    }
}

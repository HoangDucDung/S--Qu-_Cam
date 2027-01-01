namespace Project.SoQuy.Application.Contract.DTOs.Auths
{
    /// <summary>
    /// DTO cho response trả về sau khi đăng nhập thành công
    /// </summary>
    public class AuthResponseDto
    {
        /// <summary>
        /// JWT Access Token
        /// </summary>
        public string AccessToken { get; set; } = string.Empty;

        /// <summary>
        /// Refresh Token để lấy Access Token mới khi hết hạn
        /// </summary>
        public string RefreshToken { get; set; } = string.Empty;

        /// <summary>
        /// UserId
        /// </summary>
        public Guid UserId { get; set; } = Guid.Empty;

        /// <summary>
        /// Họ tên người dùng
        /// </summary>
        public string FullName { get; set; } = string.Empty;

        /// <summary>
        /// Email người dùng
        /// </summary>
        public string Email { get; set; } = string.Empty;

        /// <summary>
        /// Bật require 2FA
        /// </summary>
        public bool RequiresTwoFactor { get; set; }

        /// <summary>
        /// Roles
        /// </summary>
        public IList<string> Roles { get; set; } = [];
    }
}

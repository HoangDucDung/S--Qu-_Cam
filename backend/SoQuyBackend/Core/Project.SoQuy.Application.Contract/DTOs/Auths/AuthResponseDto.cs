namespace Project.SoQuy.Application.Contract.DTOs.Auths
{
    /// <summary>
    /// DTO cho response của đăng nhập và làm mới token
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
        /// Email người dùng, rỗng nếu không có hoặc chưa được nhà cung cấp xác minh
        /// </summary>
        public string Email { get; set; } = string.Empty;

        /// <summary>
        /// <c>true</c> khi chính yêu cầu đăng nhập này vừa tạo tài khoản — app báo "tài khoản mới". Làm mới token luôn <c>false</c>.
        /// </summary>
        public bool IsNewAccount { get; set; }

        /// <summary>
        /// Roles
        /// </summary>
        public IList<string> Roles { get; set; } = [];
    }
}

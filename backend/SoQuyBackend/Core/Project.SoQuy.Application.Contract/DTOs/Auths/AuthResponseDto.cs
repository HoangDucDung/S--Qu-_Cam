namespace Project.SoQuy.Application.Contract.DTOs.Auths
{
    /// <summary>
    /// DTO cho response của đăng nhập, xác nhận tạo tài khoản và làm mới token
    /// </summary>
    public class AuthResponseDto
    {
        /// <summary>
        /// JWT Access Token — rỗng khi <see cref="RequiresRegistration"/>
        /// </summary>
        public string AccessToken { get; set; } = string.Empty;

        /// <summary>
        /// Refresh Token để lấy Access Token mới khi hết hạn — rỗng khi <see cref="RequiresRegistration"/>
        /// </summary>
        public string RefreshToken { get; set; } = string.Empty;

        /// <summary>
        /// UserId
        /// </summary>
        public Guid UserId { get; set; } = Guid.Empty;

        /// <summary>
        /// Họ tên người dùng. Khi <see cref="RequiresRegistration"/>: tên gợi ý từ Google, rỗng nếu không có
        /// </summary>
        public string FullName { get; set; } = string.Empty;

        /// <summary>
        /// Email người dùng, rỗng nếu không có hoặc chưa được nhà cung cấp xác minh
        /// </summary>
        public string Email { get; set; } = string.Empty;

        /// <summary>
        /// Chưa có tài khoản: app phải hỏi xác nhận tên và điều khoản rồi gọi <c>register/*</c>. Máy chủ chưa lưu gì.
        /// </summary>
        public bool RequiresRegistration { get; set; }

        /// <summary>
        /// Phiên bản điều khoản hiện hành để app gửi lại ở <c>register/*</c>. Chỉ có khi <see cref="RequiresRegistration"/>, còn lại rỗng
        /// </summary>
        public string LegalVersion { get; set; } = string.Empty;

        /// <summary>
        /// Roles
        /// </summary>
        public IList<string> Roles { get; set; } = [];
    }
}

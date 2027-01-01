namespace Project.SoQuy.Libs.Constants.ErrorMessage
{
    /// <summary>
    /// Thông điệp lỗi liên quan đến xác thực và ủy quyền
    /// </summary>
    public partial class ErrorMessage
    {
        /// <summary>
        /// Mã xác thực không hợp lệ hoặc đã hết hạn
        /// </summary>
        public const string InvalidToken = "Mã xác thực không hợp lệ hoặc đã hết hạn.";

        /// <summary>
        /// Tài khoản không tồn tại
        /// </summary>
        public const string AccountNotFound = "Tài khoản không tồn tại.";

        /// <summary>
        /// Chưa đăng nhập hoặc Token không hợp lệ
        /// </summary>
        public const string Unauthorized = "Chưa đăng nhập hoặc Token không hợp lệ.";

        /// <summary>
        /// Không có quyền truy cập
        /// </summary>
        public const string Forbidden = "Không có quyền truy cập.";

        /// <summary>
        /// Đăng ký tài khoản thất bại
        /// </summary>
        public const string RegistrationFailed = "Đăng ký tài khoản thất bại.";

        /// <summary>
        /// Refresh token đã hết hạn.
        /// </summary>
        public const string RefreshTokenExpired = "Refresh token đã hết hạn.";

        /// <summary>
        /// Refresh token đã bị thu hồi hoặc không hợp lệ.
        /// </summary>
        public const string RefreshTokenRevoked = "Refresh token không hợp lệ hoặc đã bị thu hồi.";

        /// <summary>
        /// Phát hiện tái sử dụng refresh token — phiên của máy đó bị thu hồi.
        /// </summary>
        public const string RefreshTokenReuseDetected = "Phiên đăng nhập không còn an toàn. Vui lòng đăng nhập lại.";

        /// <summary>
        /// UserId trong request không khớp với token trong DB.
        /// </summary>
        public const string RefreshTokenUserMismatch = "Thông tin xác thực không khớp.";

        /// <summary>
        /// AccessToken không khớp với RefreshToken (pair validation thất bại).
        /// </summary>
        public const string RefreshTokenAccessTokenMismatch = "AccessToken không khớp với RefreshToken.";

        /// <summary>
        /// Số điện thoại không đúng định dạng di động Việt Nam.
        /// </summary>
        public const string InvalidPhoneNumber = "Số điện thoại không hợp lệ (VD: 0912345678).";

        /// <summary>
        /// Số điện thoại đã được tài khoản khác sử dụng.
        /// </summary>
        public const string PhoneNumberAlreadyExists = "Số điện thoại đã được tài khoản khác sử dụng.";

        /// <summary>
        /// Không gửi được email chứa mã xác thực.
        /// </summary>
        public const string EmailSendFailed = "Không gửi được mã xác thực tới email của bạn. Vui lòng thử lại sau.";

        /// <summary>
        /// Tài khoản bị khoá do vi phạm Điều khoản (kiểm duyệt quyết định <c>ban</c>).
        /// </summary>
        public const string AccountSuspended = "Tài khoản đã bị khoá do vi phạm Điều khoản sử dụng. Liên hệ support@soquy.example nếu cần hỗ trợ.";

        /// <summary>
        /// Google / Apple đang lỗi hoặc mất kết nối.
        /// </summary>
        public const string ExternalProviderUnavailable = "Chưa kết nối được tới Google / Apple. Vui lòng thử lại.";
    }
}

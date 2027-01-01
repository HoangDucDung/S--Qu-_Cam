namespace Project.SoQuy.Libs.Constants.ErrorMessage
{
    /// <summary>
    /// Thông điệp lỗi liên quan đến xác thực và ủy quyền
    /// </summary>
    public partial class ErrorMessage
    {
        /// <summary>
        /// Thông tin đăng nhập không chính xác
        /// </summary>
        public const string InvalidCredentials = "Thông tin đăng nhập không chính xác.";

        /// <summary>
        /// Email chưa được xác thực
        /// </summary>
        public const string EmailNotConfirmed = "Email chưa được xác thực.";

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
        /// Tài khoản đã tồn tại (ví dụ: email đã được sử dụng)
        /// </summary>
        public const string AccountAlreadyExists = "Email này đã được sử dụng.";

        /// <summary>
        /// Đăng ký tài khoản thất bại
        /// </summary>
        public const string RegistrationFailed = "Đăng ký tài khoản thất bại.";

        /// <summary>
        /// Tạo token thất bại (ví dụ: lỗi khi sinh JWT hoặc mã 2FA)
        /// </summary>
        public const string CreateTokenFailer = "Tạo token thất bại";

        /// <summary>
        /// Refresh token đã hết hạn.
        /// </summary>
        public const string RefreshTokenExpired = "Refresh token đã hết hạn.";

        /// <summary>
        /// Refresh token đã bị thu hồi hoặc không hợp lệ.
        /// </summary>
        public const string RefreshTokenRevoked = "Refresh token không hợp lệ hoặc đã bị thu hồi.";

        /// <summary>
        /// Phát hiện tái sử dụng refresh token — toàn bộ session bị thu hồi.
        /// </summary>
        public const string RefreshTokenReuseDetected = "Phát hiện tái sử dụng token. Toàn bộ phiên đăng nhập đã bị thu hồi.";

        /// <summary>
        /// UserId trong request không khớp với token trong DB.
        /// </summary>
        public const string RefreshTokenUserMismatch = "Thông tin xác thực không khớp.";

        /// <summary>
        /// AccessToken không khớp với RefreshToken (pair validation thất bại).
        /// </summary>
        public const string RefreshTokenAccessTokenMismatch = "AccessToken không khớp với RefreshToken.";

        /// <summary>
        /// Tên người dùng đã có người dùng khi đăng ký.
        /// </summary>
        public const string UserNameAlreadyExists = "Tên người dùng đã được sử dụng.";

        /// <summary>
        /// Tên người dùng sai định dạng.
        /// </summary>
        public const string InvalidUserName = "Tên người dùng chỉ gồm 3–30 ký tự: chữ không dấu, số, dấu chấm hoặc gạch dưới.";

        /// <summary>
        /// Mật khẩu hiện tại không đúng khi đổi mật khẩu.
        /// </summary>
        public const string CurrentPasswordIncorrect = "Mật khẩu hiện tại không đúng.";

        /// <summary>
        /// Mật khẩu mới không đạt quy tắc (≥ 6 ký tự, có chữ thường, chữ hoa và số).
        /// </summary>
        public const string InvalidNewPassword = "Mật khẩu mới cần ít nhất 6 ký tự, có chữ thường, chữ hoa và số.";

        /// <summary>
        /// Mật khẩu mới trùng mật khẩu hiện tại.
        /// </summary>
        public const string NewPasswordSameAsCurrent = "Mật khẩu mới phải khác mật khẩu hiện tại.";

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
        /// Mã đặt lại mật khẩu không đúng / hết hạn.
        /// </summary>
        public const string PasswordResetCodeInvalid = "Mã xác nhận không đúng hoặc đã hết hạn.";

        /// <summary>
        /// Nhập sai mã đặt lại mật khẩu quá nhiều lần.
        /// </summary>
        public const string PasswordResetTooManyAttempts = "Bạn đã nhập sai quá nhiều lần. Hãy gửi lại mã mới.";

        /// <summary>
        /// Identity từ chối mật khẩu ngẫu nhiên khi đặt lại (hiếm — mật khẩu luôn đạt quy tắc).
        /// </summary>
        public const string PasswordResetFailed = "Không đặt lại được mật khẩu. Vui lòng thử lại.";

        /// <summary>
        /// Tài khoản bị khoá do vi phạm Điều khoản (kiểm duyệt quyết định <c>ban</c>).
        /// </summary>
        public const string AccountSuspended = "Tài khoản đã bị khoá do vi phạm Điều khoản sử dụng. Liên hệ support@soquy.example nếu cần hỗ trợ.";
    }
}

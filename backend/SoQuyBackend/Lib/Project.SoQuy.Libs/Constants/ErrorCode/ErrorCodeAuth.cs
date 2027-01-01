namespace Project.SoQuy.Libs.Constants.ErrorCode
{
    /// <summary>
    /// Mã lỗi liên quan đến xác thực (Authentication) và ủy quyền (Authorization) - 1000
    /// </summary>
    public partial class ErrorCode
    {
        /// <summary>
        /// Thông tin đăng nhập không chính xác
        /// </summary>
        public const int InvalidCredentials = 1000;

        /// <summary>
        /// Email chưa được xác thực
        /// </summary>
        public const int EmailNotConfirmed = 1001;

        /// <summary>
        /// Mã xác thực không hợp lệ hoặc đã hết hạn
        /// </summary>
        public const int InvalidToken = 1002;

        /// <summary>
        /// Tài khoản không tồn tại
        /// </summary>
        public const int AccountNotFound = 1003;

        /// <summary>
        /// Chưa đăng nhập hoặc Token không hợp lệ
        /// </summary>
        public const int Unauthorized = 1004;

        /// <summary>
        /// Không có quyền truy cập
        /// </summary>
        public const int Forbidden = 1005;

        /// <summary>
        /// Tài khoản đã tồn tại (ví dụ: email đã được sử dụng)
        /// </summary>
        public const int AccountAlreadyExists = 1006;

        /// <summary>
        /// Đăng ký tài khoản thất bại
        /// </summary>
        public const int RegistrationFailed = 1007;

        /// <summary>
        /// Tạo token thất bại (ví dụ: lỗi khi sinh JWT hoặc mã 2FA)
        /// </summary>
        public const int CreateTokenFailer = 1008;

        /// <summary>
        /// Password không đúng hoặc đăng nhập thất bại.
        /// </summary>
        public const int PasswordFailer = 1009;

        /// <summary>
        /// Password không hợp lệ.
        /// </summary>
        public const int InvalidPassword = 1010;

        /// <summary>
        /// Refresh token đã hết hạn.
        /// </summary>
        public const int RefreshTokenExpired = 1011;

        /// <summary>
        /// Refresh token đã bị thu hồi hoặc không hợp lệ.
        /// </summary>
        public const int RefreshTokenRevoked = 1012;

        /// <summary>
        /// Phát hiện tái sử dụng refresh token (reuse attack) — toàn bộ session bị thu hồi.
        /// </summary>
        public const int RefreshTokenReuseDetected = 1013;

        /// <summary>
        /// UserId trong request không khớp với token trong DB.
        /// </summary>
        public const int RefreshTokenUserMismatch = 1014;

        /// <summary>
        /// AccessToken không khớp với RefreshToken (pair validation thất bại).
        /// </summary>
        public const int RefreshTokenAccessTokenMismatch = 1015;

        /// <summary>
        /// Tên người dùng đã có người dùng khi đăng ký.
        /// </summary>
        public const int UserNameAlreadyExists = 1016;

        /// <summary>
        /// Tên người dùng sai định dạng (3–30 ký tự: chữ không dấu, số, dấu chấm, gạch dưới).
        /// </summary>
        public const int InvalidUserName = 1017;

        /// <summary>
        /// Mật khẩu hiện tại không đúng khi đổi mật khẩu.
        /// </summary>
        public const int CurrentPasswordIncorrect = 1018;

        /// <summary>
        /// Số điện thoại không đúng định dạng di động Việt Nam.
        /// </summary>
        public const int InvalidPhoneNumber = 1019;

        /// <summary>
        /// Số điện thoại đã được tài khoản khác sử dụng.
        /// </summary>
        public const int PhoneNumberAlreadyExists = 1020;

        /// <summary>
        /// Không gửi được email chứa mã xác thực (hộp thư dự án lỗi / hết thời gian / chưa cấu hình) — HTTP 422.
        /// </summary>
        public const int EmailSendFailed = 1021;

        /// <summary>
        /// Mã đặt lại mật khẩu không đúng / hết hạn / email không có tài khoản — HTTP 422.
        /// </summary>
        public const int PasswordResetCodeInvalid = 1022;

        /// <summary>
        /// Nhập sai mã đặt lại mật khẩu quá 5 lần — mã bị huỷ, phải gửi mã mới — HTTP 422.
        /// </summary>
        public const int PasswordResetTooManyAttempts = 1023;

        /// <summary>
        /// Tài khoản đã bị khoá do vi phạm Điều khoản (kiểm duyệt quyết định <c>ban</c>): không đăng nhập / làm mới token được,
        /// token đang dùng bị từ chối — HTTP 401.
        /// </summary>
        public const int AccountSuspended = 1024;
    }
}

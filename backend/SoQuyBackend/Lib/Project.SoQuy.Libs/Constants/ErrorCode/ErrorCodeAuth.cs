namespace Project.SoQuy.Libs.Constants.ErrorCode
{
    /// <summary>
    /// Mã lỗi liên quan đến xác thực (Authentication) và ủy quyền (Authorization) - 1000.
    /// 1000, 1001, 1006, 1008–1010, 1016–1018, 1022, 1023 từng thuộc đăng nhập mật khẩu, đã bỏ — KHÔNG dùng lại số cũ.
    /// </summary>
    public partial class ErrorCode
    {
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
        /// Đăng ký tài khoản thất bại
        /// </summary>
        public const int RegistrationFailed = 1007;

        /// <summary>
        /// Refresh token đã hết hạn.
        /// </summary>
        public const int RefreshTokenExpired = 1011;

        /// <summary>
        /// Refresh token đã bị thu hồi hoặc không hợp lệ.
        /// </summary>
        public const int RefreshTokenRevoked = 1012;

        /// <summary>
        /// Phát hiện tái sử dụng refresh token (reuse attack) — phiên của máy đó bị thu hồi.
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
        /// Tài khoản đã bị khoá do vi phạm Điều khoản (kiểm duyệt quyết định <c>ban</c>): không đăng nhập / làm mới token được,
        /// token đang dùng bị từ chối — HTTP 401.
        /// </summary>
        public const int AccountSuspended = 1024;

        /// <summary>
        /// Không lấy được khoá công khai của Google / Apple nên chưa kiểm được đăng nhập — HTTP 503, thử lại được.
        /// </summary>
        public const int ExternalProviderUnavailable = 1025;
    }
}

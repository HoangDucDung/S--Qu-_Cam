namespace Project.SoQuy.Domain.Share.Constants.Auths
{
    /// <summary>
    /// Giới hạn các trường tài khoản / người dùng — dùng chung cho attribute DTO (Auth + Business) và app
    /// (mobile/constants/fieldLimits.ts). Cột AspNetUsers: Email / UserName varchar(256); FullName, PhoneNumber longtext
    /// (không giới hạn ở DB → API giới hạn).
    /// </summary>
    public static class UserFieldConstants
    {
        /// <summary>Email — cột <c>AspNetUsers.Email</c> varchar(256)</summary>
        public const int EmailMaxLength = 256;

        /// <summary>Ô đăng nhập nhận email hoặc tên người dùng → theo email (dài hơn)</summary>
        public const int LoginIdentifierMaxLength = EmailMaxLength;

        /// <summary>Họ và tên (đăng ký + sửa hồ sơ)</summary>
        public const int FullNameMaxLength = 50;

        /// <summary>Số điện thoại hồ sơ, trước chuẩn hoá (còn khoảng trắng / dấu)</summary>
        public const int PhoneNumberMaxLength = 20;

        /// <summary>Tên người dùng: 3–30 ký tự chữ không dấu, số, dấu chấm, gạch dưới</summary>
        public const string UserNamePattern = @"^[A-Za-z0-9._]{3,30}$";

        /// <summary>Mật khẩu tối thiểu (Identity còn đòi chữ thường, chữ hoa, số)</summary>
        public const int PasswordMinLength = 6;

        /// <summary>Mật khẩu tối đa — chỉ lưu bản băm, giới hạn để chặn chuỗi cực dài</summary>
        public const int PasswordMaxLength = 128;

        /// <summary>Mã xác thực / OTP gửi qua email (6 số; để dư cho khoảng trắng khi dán)</summary>
        public const int VerificationCodeMaxLength = 10;

        /// <summary>ID token Google (JWT) gửi lên khi đăng nhập Google</summary>
        public const int GoogleIdTokenMaxLength = 4096;

        /// <summary>Identity token Apple (JWT) gửi lên khi đăng nhập Apple</summary>
        public const int AppleIdentityTokenMaxLength = 4096;

        /// <summary>Giới hạn mã ủy quyền Apple gửi qua header khi xóa tài khoản.</summary>
        public const int AppleAuthorizationCodeMaxLength = 4096;

        /// <summary>Nonce gốc app tạo cho mỗi lần đăng nhập Apple (UUID / chuỗi ngẫu nhiên)</summary>
        public const int AppleNonceMaxLength = 128;

        /// <summary>Refresh token — cột <c>RefreshTokens.RefreshToken</c> varchar(128)</summary>
        public const int RefreshTokenMaxLength = 128;

        /// <summary>Access token kèm khi làm mới — cột <c>RefreshTokens.AccessToken</c> varchar(2048)</summary>
        public const int AccessTokenMaxLength = 2048;

        /// <summary>Tên thiết bị — cột <c>RefreshTokens.DeviceName</c> varchar(200)</summary>
        public const int DeviceNameMaxLength = 200;
    }
}

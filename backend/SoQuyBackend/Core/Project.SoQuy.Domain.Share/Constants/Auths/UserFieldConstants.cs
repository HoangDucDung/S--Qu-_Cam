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

        /// <summary>Họ và tên (tạo tài khoản + sửa hồ sơ)</summary>
        public const int FullNameMaxLength = 50;

        /// <summary>Tên Apple app gửi kèm <c>login/apple</c>; máy chủ cắt còn <see cref="FullNameMaxLength"/> khi tạo tài khoản</summary>
        public const int AppleFullNameMaxLength = 200;

        /// <summary>Tên tạm khi Google / Apple không cung cấp tên (FR-004)</summary>
        public const string DefaultFullName = "Thành viên mới";

        /// <summary>Số điện thoại hồ sơ, trước chuẩn hoá (còn khoảng trắng / dấu)</summary>
        public const int PhoneNumberMaxLength = 20;

        /// <summary>ID token Google (JWT) gửi lên khi đăng nhập Google</summary>
        public const int GoogleIdTokenMaxLength = 4096;

        /// <summary>Identity token Apple (JWT) gửi lên khi đăng nhập Apple</summary>
        public const int AppleIdentityTokenMaxLength = 4096;

        /// <summary>Giới hạn mã ủy quyền Apple gửi qua header khi xóa tài khoản.</summary>
        public const int AppleAuthorizationCodeMaxLength = 4096;

        /// <summary>Nonce gốc app tạo cho mỗi lần đăng nhập Apple (UUID / chuỗi ngẫu nhiên)</summary>
        public const int AppleNonceMaxLength = 128;

        /// <summary>Chuỗi <c>state</c> app tạo khi mở trang đăng nhập Apple trên Android</summary>
        public const int AppleStateMaxLength = 128;

        /// <summary>Refresh token — cột <c>RefreshTokens.RefreshToken</c> varchar(128)</summary>
        public const int RefreshTokenMaxLength = 128;

        /// <summary>Access token kèm khi làm mới — cột <c>RefreshTokens.AccessToken</c> varchar(2048)</summary>
        public const int AccessTokenMaxLength = 2048;

        /// <summary>Tên thiết bị — cột <c>RefreshTokens.DeviceName</c> varchar(200)</summary>
        public const int DeviceNameMaxLength = 200;
    }
}

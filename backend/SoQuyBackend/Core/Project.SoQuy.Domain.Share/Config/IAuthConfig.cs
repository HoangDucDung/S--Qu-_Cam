namespace Project.SoQuy.Domain.Share.Config
{
    /// <summary>
    /// Cấu hình JWT (Config/auth.json, khoá <c>AuthConfig</c>)
    /// </summary>
    public interface IAuthConfig
    {
        /// <summary>Khoá bí mật ký JWT (HMAC) — KHÔNG commit giá trị thật</summary>
        public string SecretKey { get; }

        /// <summary>Giá trị <c>iss</c> của token và giá trị kiểm khi xác thực</summary>
        public string Issuer { get; }

        /// <summary>Giá trị <c>aud</c> của token và giá trị kiểm khi xác thực</summary>
        public string Audience { get; }

        /// <summary>Thời hạn access token (JWT), tính bằng GIÂY — VD 3600 = 1 giờ</summary>
        public int ExpiresTime { get; }

        /// <summary>
        /// Thời hạn refresh token (<c>RefreshTokenManager.CreateAsync</c>), tính bằng GIÂY — VD 2592000 = 30 ngày
        /// </summary>
        public int RefreshTokenTime { get; }
    }
}

namespace Project.SoQuy.Domain.Share.Config
{
    /// <summary>
    /// Cấu hình Google — dùng cho đăng nhập Google.
    /// </summary>
    public interface IGoogleConfig
    {
        /// <summary>
        /// Địa chỉ gốc Google OAuth (VD https://www.googleapis.com) — dùng gọi <c>/oauth2/v3/tokeninfo</c> kiểm id token
        /// </summary>
        public string Url { get; set; }
    }
}

namespace Project.SoQuy.Domain.Share.Config
{
    /// <summary>
    /// Cấu hình xác thực và thu hồi quyền đăng nhập Apple.
    /// </summary>
    public interface IAppleConfig
    {
        /// <summary>
        /// Địa chỉ gốc Apple ID, dùng làm <c>iss</c> của identity token và <c>aud</c> của client secret.
        /// </summary>
        public string Url { get; set; }

        /// <summary>URL lấy khoá công khai.</summary>
        public string KeysUrl { get; set; }
        /// <summary>URL đổi mã uỷ quyền lấy token.</summary>
        public string TokenUrl { get; set; }
        /// <summary>URL thu hồi token.</summary>
        public string RevokeUrl { get; set; }
        /// <summary>Thời gian lưu khoá công khai trong bộ nhớ.</summary>
        public TimeSpan KeysLifetime { get; set; }
        /// <summary>Thời hạn của client secret do backend ký.</summary>
        public TimeSpan ClientSecretLifetime { get; set; }
        /// <summary>Sai lệch đồng hồ cho phép khi kiểm tra thời hạn token.</summary>
        public TimeSpan ClockSkew { get; set; }

        /// <summary>
        /// Các <c>aud</c> được chấp nhận: bundle id của app iOS (VD vn.com.soquy) đứng đầu, rồi Services ID dùng cho
        /// đăng nhập trên Android. Rỗng → mọi identity token đều bị từ chối.
        /// </summary>
        public string[] ClientIds { get; set; }

        /// <summary>
        /// Link mở lại app Android sau khi Apple gọi <c>login/apple/callback</c> (VD soquy://auth/apple). Chỉ lấy từ cấu hình,
        /// không nhận từ request.
        /// </summary>
        public string AppReturnUrl { get; set; }

        /// <summary>Mã nhóm phát triển của Apple.</summary>
        public string TeamId { get; set; }
        /// <summary>Mã khoá dùng để ký client secret.</summary>
        public string KeyId { get; set; }
        /// <summary>Khoá riêng dạng PEM, nạp từ User Secrets hoặc biến môi trường.</summary>
        public string PrivateKey { get; set; }

        /// <summary>
        /// Địa chỉ của <c>reauth/apple/callback</c>, dùng khi xác nhận lại danh tính trên Android. Phải trùng từng ký tự với khai báo ở Services ID.
        /// </summary>
        public string AndroidReauthRedirectUri { get; set; }

        /// <summary>Địa chỉ trang web xóa tài khoản. Phải trùng từng ký tự với khai báo ở Services ID.</summary>
        public string WebRedirectUri { get; set; }
    }
}

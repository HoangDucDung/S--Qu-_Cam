namespace Project.SoQuy.Domain.Share.Config
{
    /// <summary>
    /// Cấu hình đăng nhập Google: kiểm ID token, đổi mã ủy quyền và thu hồi quyền tại máy chủ.
    /// </summary>
    public interface IGoogleConfig
    {
        /// <summary>URL lấy khoá công khai Google dùng ký ID token (dạng JWKS).</summary>
        public string KeysUrl { get; set; }

        /// <summary>Các <c>iss</c> được chấp nhận — Google dùng cả hai dạng có và không có <c>https://</c>.</summary>
        public string[] Issuers { get; set; }

        /// <summary>
        /// Các <c>aud</c> được chấp nhận: OAuth client ID loại Web mà app truyền vào <c>webClientId</c>.
        /// Rỗng → mọi ID token đều bị từ chối.
        /// </summary>
        public string[] ClientIds { get; set; }

        /// <summary>Thời gian lưu khoá công khai trong bộ nhớ.</summary>
        public TimeSpan KeysLifetime { get; set; }

        /// <summary>Sai lệch đồng hồ cho phép khi kiểm tra thời hạn token.</summary>
        public TimeSpan ClockSkew { get; set; }

        /// <summary>URL đổi mã ủy quyền lấy token.</summary>
        public string TokenUrl { get; set; }

        /// <summary>URL thu hồi token.</summary>
        public string RevokeUrl { get; set; }

        /// <summary>
        /// Khóa bí mật của web client (<see cref="ClientIds"/> đầu tiên), nạp từ User Secrets hoặc biến môi trường. Trống → không xác nhận
        /// được danh tính để xóa tài khoản.
        /// </summary>
        public string ClientSecret { get; set; }

        /// <summary>Origin của trang web xóa tài khoản (VD https://soquy.vn, không có dấu / cuối), là <c>redirect_uri</c> của mã cấp dạng popup.</summary>
        public string WebOrigin { get; set; }
    }
}

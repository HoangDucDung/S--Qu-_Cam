using Project.SoQuy.Domain.Entities.Auths;

namespace Project.SoQuy.Domain.Managers.Auths
{
    /// <summary>
    /// Nghiệp vụ refresh token: sinh, xoay vòng và thu hồi theo từng phiên (mỗi lần đăng nhập trên một máy là một phiên)
    /// </summary>
    public interface IRefreshTokenManager
    {
        /// <summary>
        /// Sinh refresh token ngẫu nhiên (64 bytes → Base64Url).
        /// </summary>
        /// <returns>Chuỗi Base64Url an toàn, không padding</returns>
        string GenerateToken();

        /// <summary>
        /// Kiểm cặp token app gửi lên để làm mới và đánh dấu token đó hết dùng (chưa commit).
        /// Token đã bị thay nhưng token thay thế CHƯA được dùng → coi là app mất phản hồi do mạng: thu hồi token thay thế và
        /// cho làm mới tiếp. Token đã bị thay và token thay thế cũng đã dùng hoặc thu hồi → thu hồi ngay riêng phiên này.
        /// </summary>
        /// <param name="refreshToken">Giá trị refresh token từ client</param>
        /// <param name="accessToken">Access token đi kèm, phải khớp cặp đã cấp</param>
        /// <param name="cancellationToken">Tín hiệu hủy yêu cầu</param>
        /// <returns>Token vừa hết dùng, để truyền vào <see cref="CreateAsync"/></returns>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.AuthException">
        /// 1011 hết hạn; 1012 không tồn tại hoặc đã thu hồi; 1013 dùng lại token cũ; 1015 access token không khớp
        /// </exception>
        Task<RefreshTokenEntity> ConsumeAsync(string refreshToken, string? accessToken, CancellationToken cancellationToken = default);

        /// <summary>
        /// Tạo và lưu refresh token mới của một phiên (chưa commit).
        /// </summary>
        /// <param name="userId">Id của user</param>
        /// <param name="sessionId">Phiên đăng nhập</param>
        /// <param name="refreshToken">Giá trị token đã sinh</param>
        /// <param name="accessToken">Access token đi kèm</param>
        /// <param name="deviceName">Tên thiết bị (tùy chọn)</param>
        /// <param name="replaced">Token vừa bị thay khi làm mới; <c>null</c> khi đăng nhập</param>
        /// <param name="cancellationToken">Tín hiệu hủy yêu cầu</param>
        Task CreateAsync(Guid userId, Guid sessionId, string refreshToken, string accessToken, string? deviceName,
            RefreshTokenEntity? replaced = null, CancellationToken cancellationToken = default);

        /// <summary>
        /// Đăng xuất: thu hồi cả phiên chứa token này, ghi ngay. Không chạm phiên khác của cùng người dùng.
        /// Token không tồn tại hoặc đã thu hồi → không làm gì, không ném lỗi.
        /// </summary>
        /// <param name="refreshToken">Refresh token của máy cần đăng xuất</param>
        /// <param name="cancellationToken">Tín hiệu hủy yêu cầu</param>
        Task RevokeSessionAsync(string refreshToken, CancellationToken cancellationToken = default);
    }
}

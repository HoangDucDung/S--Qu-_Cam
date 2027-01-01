using Project.SoQuy.Domain.Entities.Auths;

namespace Project.SoQuy.Domain.Managers.Auths
{
    /// <summary>
    /// Manager xử lý toàn bộ nghiệp vụ liên quan đến Refresh Token:
    /// sinh token, xác thực, rotation, revoke.
    /// </summary>
    public interface IRefreshTokenManager
    {
        /// <summary>
        /// Sinh refresh token ngẫu nhiên (64 bytes → Base64Url).
        /// </summary>
        /// <returns>Chuỗi Base64Url an toàn, không padding</returns>
        string GenerateToken();

        /// <summary>
        /// Xác thực token, kiểm tra AccessToken pairing và đánh dấu revoke token cũ.
        /// Nếu phát hiện reuse attack (token đã revoked được dùng lại) → revoke toàn bộ token của user và throw.
        /// </summary>
        /// <param name="refreshToken">Giá trị refresh token từ client</param>
        /// <param name="accessToken">AccessToken đi kèm — dùng để pair validation (SHA256 hash so sánh với DB)</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns>Entity của token hợp lệ (đã set IsRevoked = true, chưa commit)</returns>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.AuthException">
        /// Khi token không tồn tại, hết hạn, AccessToken không khớp, hoặc phát hiện reuse attack.
        /// </exception>
        Task<RefreshTokenEntity> ValidateAndRevokeAsync(string refreshToken, string? accessToken, CancellationToken cancellationToken = default);

        /// <summary>
        /// Tạo và lưu RefreshToken mới vào repository (không CommitAsync).
        /// </summary>
        /// <param name="userId">Id của user</param>
        /// <param name="refreshToken">Giá trị token đã sinh</param>
        /// <param name="accessToken">AccessToken đi kèm — hash SHA256 sẽ được lưu vào DB</param>
        /// <param name="deviceName">Tên thiết bị (tùy chọn)</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task CreateAsync(Guid userId, string refreshToken, string accessToken, string? deviceName, CancellationToken cancellationToken = default);

        /// <summary>
        /// Thu hồi một RefreshToken cụ thể (dùng cho logout). Idempotent — không throw nếu token không tồn tại.
        /// Không CommitAsync.
        /// </summary>
        /// <param name="refreshToken">Giá trị refresh token cần thu hồi</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task RevokeAsync(string refreshToken, CancellationToken cancellationToken = default);

        /// <summary>
        /// Thu hồi MỌI RefreshToken còn hiệu lực của người dùng (đăng xuất mọi thiết bị — VD sau khi đặt lại mật khẩu).
        /// Cập nhật hàng loạt, tự lưu (không cần CommitAsync).
        /// </summary>
        /// <param name="userId">Người dùng</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task RevokeAllAsync(Guid userId, CancellationToken cancellationToken = default);
    }
}

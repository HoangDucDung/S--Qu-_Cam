namespace Project.SoQuy.Domain.Share.Models.Auths
{
    /// <summary>
    /// Kiểm tra trạng thái tài khoản ở MỌI request có token (gọi từ <c>JwtBearerEvents.OnTokenValidated</c> của Host.Base) —
    /// token đã cấp vẫn còn hạn nhưng tài khoản bị khoá (kiểm duyệt quyết định <c>ban</c>) thì request bị từ chối 401.
    /// </summary>
    public interface IAccountStatusChecker
    {
        /// <summary>
        /// Tài khoản có đang bị khoá không (<c>LockoutEnabled</c> và <c>LockoutEnd</c> còn trong tương lai). Không ghi dữ liệu.
        /// Tài khoản không tồn tại (đã xoá) cũng trả <c>true</c> để token cũ không dùng được nữa.
        /// </summary>
        Task<bool> IsSuspendedAsync(Guid userId, CancellationToken cancellationToken = default);
    }
}

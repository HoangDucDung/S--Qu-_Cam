using Project.SoQuy.Domain.Share.Enums.Auths;

namespace Project.SoQuy.Domain.Share.Models.Auths
{
    /// <summary>
    /// Kiểm tra tài khoản và phiên ở MỌI request có token (gọi từ <c>JwtBearerEvents.OnTokenValidated</c> của Host.Base) — token
    /// còn hạn nhưng tài khoản bị khoá hoặc phiên đã đăng xuất thì request bị từ chối 401.
    /// </summary>
    public interface IAccountStatusChecker
    {
        /// <summary>
        /// Trạng thái của phiên <paramref name="sessionId"/> thuộc tài khoản <paramref name="userId"/>, đọc bằng một truy vấn. Không ghi dữ liệu.
        /// Tài khoản bị khoá (<c>LockoutEnabled</c> và <c>LockoutEnd</c> còn trong tương lai) hoặc không tồn tại → <c>Suspended</c>;
        /// phiên không còn refresh token hiệu lực, hoặc thuộc người khác → <c>Revoked</c>.
        /// </summary>
        Task<SessionStatus> GetSessionStatusAsync(Guid userId, Guid sessionId, CancellationToken cancellationToken = default);
    }
}

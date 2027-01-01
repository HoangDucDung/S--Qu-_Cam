using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Models.Auths;

namespace Project.SoQuy.Domain.Managers.Auths
{
    /// <summary>
    /// Nghiệp vụ miền xác thực (bọc ASP.NET Identity): phát JWT cho một phiên đăng nhập
    /// </summary>
    public interface IAuthManager
    {
        /// <summary>
        /// Tạo access token (mang claim <c>sid</c>) và giá trị refresh token cho một phiên. Không lưu gì.
        /// </summary>
        /// <param name="user">Người dùng đăng nhập</param>
        /// <param name="sessionId">Phiên của thiết bị: mới khi đăng nhập, giữ nguyên khi làm mới token</param>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.AuthException">1024 khi tài khoản đang bị khoá (<c>LockoutEnd</c> trong tương lai)</exception>
        Task<InfoToken> GenerateJwtToken(UserEntity user, Guid sessionId);
    }
}

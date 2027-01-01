using Project.SoQuy.Domain.Entities.Auths;
using Project.SoQuy.Domain.Repositories.Base;

namespace Project.SoQuy.Domain.Repositories.Auths
{
    /// <summary>
    /// Repository interface cho RefreshTokenEntity
    /// </summary>
    public interface IRefreshTokenRepository : IRepositoryBase<RefreshTokenEntity>
    {
        /// <summary>
        /// Tìm RefreshToken theo giá trị token (có theo dõi thay đổi)
        /// </summary>
        /// <param name="token">Giá trị refresh token</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task<RefreshTokenEntity?> GetByRefreshTokenAsync(string token, CancellationToken cancellationToken = default);

        /// <summary>
        /// Thu hồi mọi refresh token còn hiệu lực của một phiên. Ghi ngay, không cần <c>CommitAsync</c>.
        /// </summary>
        /// <param name="sessionId">Phiên đăng nhập của một máy</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task RevokeBySessionIdAsync(Guid sessionId, CancellationToken cancellationToken = default);
    }
}

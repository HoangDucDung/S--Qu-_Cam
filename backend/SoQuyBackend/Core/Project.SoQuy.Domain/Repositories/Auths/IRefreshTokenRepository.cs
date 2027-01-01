using Project.SoQuy.Domain.Entities;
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
        /// Tìm RefreshToken theo giá trị token
        /// </summary>
        /// <param name="token">Giá trị refresh token</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task<RefreshTokenEntity?> GetByRefreshTokenAsync(string token, CancellationToken cancellationToken = default);

        /// <summary>
        /// Thu hồi toàn bộ RefreshToken của một user (dùng khi phát hiện reuse attack)
        /// </summary>
        /// <param name="userId">Id của user</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task RevokeAllByUserIdAsync(Guid userId, CancellationToken cancellationToken = default);
    }
}

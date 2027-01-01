using Microsoft.EntityFrameworkCore;
using Project.SoQuy.Domain.Entities.Auths;
using Project.SoQuy.Domain.Repositories.Auths;
using Project.SoQuy.Infrastructure.MySql.Repositories.Base;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Infrastructure.MySql.Repositories.Auths
{
    internal sealed class RefreshTokenRepository(ILazyloadProvider lazyloadProvider) : RepositoryBase<RefreshTokenEntity>(lazyloadProvider), IRefreshTokenRepository
    {
        public async Task<RefreshTokenEntity?> GetByRefreshTokenAsync(string token, CancellationToken cancellationToken = default)
        {
            return await GetSet().FirstOrDefaultAsync(x => x.RefreshToken == token, cancellationToken);
        }

        public async Task RevokeBySessionIdAsync(Guid sessionId, CancellationToken cancellationToken = default)
        {
            await GetSet()
                .Where(x => x.SessionId == sessionId && !x.IsRevoked)
                .ExecuteUpdateAsync(
                    setters => setters.SetProperty(x => x.IsRevoked, true),
                    cancellationToken);
        }
    }
}

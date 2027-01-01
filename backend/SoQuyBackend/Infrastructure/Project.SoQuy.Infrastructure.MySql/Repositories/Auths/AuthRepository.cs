using Microsoft.EntityFrameworkCore;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Repositories.Auths;
using Project.SoQuy.Infrastructure.MySql.Repositories.Base;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Infrastructure.MySql.Repositories.Auths
{
    internal sealed class AuthRepository(ILazyloadProvider lazyloadProvider) : RepositoryBase<UserEntity>(lazyloadProvider), IAuthRepository
    {
        public Task<UserEntity?> FindByConfirmedEmailAsync(string normalizedEmail, CancellationToken cancellationToken = default)
        {
            return GetAll().FirstOrDefaultAsync(u => u.NormalizedEmail == normalizedEmail && u.EmailConfirmed, cancellationToken);
        }

        public Task<List<UserEntity>> GetByIdsAsync(IEnumerable<Guid> userIds, CancellationToken cancellationToken = default)
        {
            var ids = userIds.Distinct().ToList();
            return GetAll().Where(u => ids.Contains(u.Id)).ToListAsync(cancellationToken);
        }

        public async Task<bool> SuspendAsync(Guid userId, DateTime now, CancellationToken cancellationToken = default)
        {
            var user = await GetSet().FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);
            if (user is null) return false;

            user.LockoutEnabled = true;
            user.LockoutEnd = SuspendedUntil;
            user.SecurityStamp = Guid.NewGuid().ToString("N");
            user.UpdatedAt = now;

            await Context.RefreshTokens.IgnoreQueryFilters().Where(t => t.UserId == userId).ExecuteDeleteAsync(cancellationToken);
            return true;
        }

        /// <summary>Khoá "vĩnh viễn" — cột LockoutEnd kiểu datetime (không phần lẻ giây) nên dùng mốc tròn thay vì MaxValue.</summary>
        private static readonly DateTimeOffset SuspendedUntil = new(9999, 12, 31, 0, 0, 0, TimeSpan.Zero);
    }
}

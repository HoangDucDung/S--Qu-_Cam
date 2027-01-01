using Microsoft.EntityFrameworkCore;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Share.Models.Auths;
using Project.SoQuy.Infrastructure.MySql.Repositories.Base;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Infrastructure.MySql.Repositories.Auths
{
    internal sealed class AccountStatusChecker(ILazyloadProvider lazyloadProvider) : RepositoryBase<UserEntity>(lazyloadProvider), IAccountStatusChecker
    {
        public async Task<bool> IsSuspendedAsync(Guid userId, CancellationToken cancellationToken = default)
        {
            // Chỉ đọc 2 cột theo khoá chính; so thời gian trong bộ nhớ (giống UserManager.IsLockedOutAsync).
            var row = await GetAll().Where(u => u.Id == userId)
                .Select(u => new { u.LockoutEnabled, u.LockoutEnd })
                .FirstOrDefaultAsync(cancellationToken);
            if (row is null) return true;
            return row.LockoutEnabled && row.LockoutEnd.HasValue && row.LockoutEnd.Value > DateTimeOffset.UtcNow;
        }
    }
}

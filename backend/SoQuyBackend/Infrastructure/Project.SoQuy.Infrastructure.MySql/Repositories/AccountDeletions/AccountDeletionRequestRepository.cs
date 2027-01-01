using Microsoft.EntityFrameworkCore;
using Project.SoQuy.Domain.Entities.AccountDeletions;
using Project.SoQuy.Domain.Repositories.AccountDeletions;
using Project.SoQuy.Infrastructure.MySql.Repositories.Base;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Infrastructure.MySql.Repositories.AccountDeletions
{
    internal sealed class AccountDeletionRequestRepository(ILazyloadProvider lazyloadProvider)
        : RepositoryBase<AccountDeletionRequestEntity>(lazyloadProvider), IAccountDeletionRequestRepository
    {
        public Task<AccountDeletionRequestEntity?> GetPendingAsync(Guid userId, CancellationToken cancellationToken = default) =>
            GetAll().FirstOrDefaultAsync(r => r.PendingUserId == userId, cancellationToken);

        public Task<bool> HasPendingAsync(Guid userId, CancellationToken cancellationToken = default) =>
            GetSet().AnyAsync(r => r.PendingUserId == userId, cancellationToken);
    }
}

using Microsoft.EntityFrameworkCore;
using Project.SoQuy.Domain.Entities.AccountDeletions;
using Project.SoQuy.Domain.Repositories.AccountDeletions;
using Project.SoQuy.Infrastructure.MySql.Repositories.Base;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Infrastructure.MySql.Repositories.AccountDeletions
{
    internal sealed class AccountDeletionVerificationRepository(ILazyloadProvider lazyloadProvider)
        : RepositoryBase<AccountDeletionVerificationEntity>(lazyloadProvider), IAccountDeletionVerificationRepository
    {
        public Task DeleteByRequestAsync(Guid requestId, CancellationToken cancellationToken = default) =>
            GetSet().IgnoreQueryFilters().Where(v => v.RequestId == requestId).ExecuteDeleteAsync(cancellationToken);
    }
}

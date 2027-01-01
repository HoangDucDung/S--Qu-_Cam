using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Repositories.Funds;
using Project.SoQuy.Infrastructure.MySql.Context;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Infrastructure.MySql.Repositories.Funds
{
    internal sealed class FundAuditLogRepository(ILazyloadProvider lazyloadProvider) : IFundAuditLogRepository
    {
        private SoQuyDbContext Context => lazyloadProvider.LazyGetRequiredService<SoQuyDbContext>();

        public async Task AddAsync(FundAuditLogEntity entity, CancellationToken cancellationToken = default)
        {
            await Context.FundAuditLogs.AddAsync(entity, cancellationToken);
        }
    }
}

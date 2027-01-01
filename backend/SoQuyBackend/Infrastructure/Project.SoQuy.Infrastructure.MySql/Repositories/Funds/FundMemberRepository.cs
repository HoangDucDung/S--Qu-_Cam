using Microsoft.EntityFrameworkCore;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Repositories.Funds;
using Project.SoQuy.Infrastructure.MySql.Repositories.Base;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Infrastructure.MySql.Repositories.Funds
{
    internal sealed class FundMemberRepository(ILazyloadProvider lazyloadProvider) : RepositoryBase<FundMemberEntity>(lazyloadProvider), IFundMemberRepository
    {
        public async Task<FundMemberEntity?> GetByUserAsync(Guid fundId, Guid userId, CancellationToken cancellationToken = default)
        {
            return await GetAll().FirstOrDefaultAsync(m => m.FundId == fundId && m.UserId == userId, cancellationToken);
        }

        public Task<bool> HasOtherAccountsAsync(Guid fundId, Guid ownerUserId, CancellationToken cancellationToken = default)
        {
            return GetSet().AnyAsync(m => m.FundId == fundId && m.UserId != null && m.UserId != ownerUserId, cancellationToken);
        }

        public async Task<IReadOnlyList<FundMemberEntity>> GetByFundAsync(Guid fundId, CancellationToken cancellationToken = default)
        {
            return await GetSet().Where(m => m.FundId == fundId).ToListAsync(cancellationToken);
        }
    }
}

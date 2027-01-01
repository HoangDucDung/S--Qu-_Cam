using Microsoft.EntityFrameworkCore;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Models.Funds;
using Project.SoQuy.Domain.Repositories.Funds;
using Project.SoQuy.Infrastructure.MySql.Repositories.Base;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Infrastructure.MySql.Repositories.Funds
{
    internal sealed class FundRepository(ILazyloadProvider lazyloadProvider) : RepositoryBase<FundEntity>(lazyloadProvider), IFundRepository
    {
        public async Task<FundEntity?> GetForUpdateAsync(Guid fundId, CancellationToken cancellationToken = default)
        {
            // Không ghép thêm gì sau FromSql: query filter hoặc FirstOrDefaultAsync làm EF bọc câu khóa vào truy vấn con
            var funds = await GetSet()
                .FromSql($"SELECT * FROM `Funds` WHERE `Id` = {fundId} AND `IsDeleted` = 0 FOR UPDATE")
                .IgnoreQueryFilters()
                .ToListAsync(cancellationToken);
            return funds.SingleOrDefault();
        }

        public async Task<FundEntity?> GetAsync(Guid fundId, CancellationToken cancellationToken = default)
        {
            return await GetAll().FirstOrDefaultAsync(f => f.Id == fundId, cancellationToken);
        }

        public async Task<FundOverview?> GetOverviewAsync(Guid fundId, Guid userId, CancellationToken cancellationToken = default)
        {
            return await GetAll()
                .Where(f => f.Id == fundId && Context.FundMembers.Any(m => m.FundId == f.Id && m.UserId == userId))
                .Join(Context.Users, f => f.OwnerUserId, u => u.Id, (f, u) => new FundOverview
                {
                    Fund = f,
                    OwnerName = u.FullName,
                    MemberCount = Context.FundMembers.Count(m => m.FundId == f.Id && m.AccountDeletedAt == null)
                })
                .FirstOrDefaultAsync(cancellationToken);
        }

        public async Task<IReadOnlyList<FundEntity>> GetByUserAsync(Guid userId, CancellationToken cancellationToken = default)
        {
            return await Context.FundMembers
                .Where(m => m.UserId == userId)
                .Join(GetAll(), m => m.FundId, f => f.Id, (m, f) => new { m.CreatedAt, Fund = f })
                .OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Fund.Id)
                .Select(x => x.Fund)
                .AsNoTracking()
                .ToListAsync(cancellationToken);
        }

        public async Task<FundEntity?> GetByCreateRequestAsync(Guid requestId, Guid ownerUserId, CancellationToken cancellationToken = default)
        {
            return await GetAll().FirstOrDefaultAsync(f => f.CreateRequestId == requestId && f.OwnerUserId == ownerUserId, cancellationToken);
        }
    }
}

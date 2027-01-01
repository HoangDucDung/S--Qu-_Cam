using System.Runtime.CompilerServices;
using Microsoft.EntityFrameworkCore;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Repositories.Auths;
using Project.SoQuy.Domain.Share.Constants.Funds;
using Project.SoQuy.Extension;
using Project.SoQuy.Infrastructure.MySql.Repositories.Base;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Infrastructure.MySql.Repositories.Auths
{
    internal sealed class AccountDeletionRepository(ILazyloadProvider lazyloadProvider) : RepositoryBase<UserEntity>(lazyloadProvider), IAccountDeletionRepository
    {
        public async Task<IReadOnlyList<string>> GetStoredFileNamesAsync(Guid userId, CancellationToken cancellationToken = default)
        {
            // Thêm bảng có tệp đính kèm → gom thêm khoá tệp của bảng đó ở đây
            var avatarFiles = await Context.Users.AsNoTracking()
                .Where(u => u.Id == userId && u.AvatarStoredFileName != null)
                .Select(u => u.AvatarStoredFileName!)
                .ToListAsync(cancellationToken);
            return [.. avatarFiles.Where(f => !string.IsNullOrEmpty(f)).Distinct()];
        }

        public async Task<IReadOnlyList<Guid>> LockOwnedFundsAsync(Guid userId, CancellationToken cancellationToken = default)
        {
            // Không ghép thêm gì sau FromSql (kể cả Select): EF sẽ bọc câu khóa vào truy vấn con
            var funds = await Context.Funds
                .FromSql($"SELECT * FROM `Funds` WHERE `OwnerUserId` = {userId} ORDER BY `Id` FOR UPDATE")
                .IgnoreQueryFilters()
                .AsNoTracking()
                .ToListAsync(cancellationToken);
            return [.. funds.Select(f => f.Id)];
        }

        public async Task<IReadOnlyList<UserEntity>> LockUsersAsync(IEnumerable<Guid> userIds, CancellationToken cancellationToken = default)
        {
            var ids = userIds.Distinct().Cast<object>().ToArray();
            if (ids.Length == 0) return [];

            // Chỉ ghép tên tham số, không ghép giá trị. Không ghép LINQ sau FromSql, như LockOwnedFundsAsync
            var placeholders = string.Join(", ", ids.Select((_, i) => $"{{{i}}}"));
            return await Context.Users
                .FromSql(FormattableStringFactory.Create($"SELECT * FROM `AspNetUsers` WHERE `Id` IN ({placeholders}) ORDER BY `Id` FOR UPDATE", ids))
                .AsNoTracking()
                .ToListAsync(cancellationToken);
        }

        public Task<bool> HasOwnedFundWithOtherAccountsAsync(Guid userId, CancellationToken cancellationToken = default)
        {
            return Context.Funds.IgnoreQueryFilters()
                .Where(f => f.OwnerUserId == userId && !f.IsDeleted)
                .AnyAsync(f => Context.FundMembers.Any(m => m.FundId == f.Id && !m.IsDeleted && m.UserId != null && m.UserId != userId), cancellationToken);
        }

        public async Task<bool> DetachMembersAsync(Guid userId, DateTime now, CancellationToken cancellationToken = default)
        {
            var fullName = await Context.Users.AsNoTracking()
                .Where(u => u.Id == userId)
                .Select(u => u.FullName)
                .FirstOrDefaultAsync(cancellationToken);
            if (fullName is null) return false;

            // Thành viên: giữ tên, gỡ tài khoản. Lịch sử của quỹ người khác trỏ tới dòng này nên không đổi
            var displayName = fullName.Truncate(FundFieldConstants.MemberDisplayNameMaxLength);
            await Context.FundMembers.IgnoreQueryFilters()
                .Where(m => m.UserId == userId)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(m => m.DisplayName, displayName)
                    .SetProperty(m => m.UserId, (Guid?)null)
                    .SetProperty(m => m.AccountDeletedAt, now), cancellationToken);
            return true;
        }

        public async Task<IReadOnlyList<Guid>> DeleteOwnedFundsAsync(Guid userId, CancellationToken cancellationToken = default)
        {
            var owned = Context.Funds.IgnoreQueryFilters().Where(f => f.OwnerUserId == userId);
            var fundIds = await owned.Select(f => f.Id).ToListAsync(cancellationToken);
            if (fundIds.Count > 0) await owned.ExecuteDeleteAsync(cancellationToken);
            return fundIds;
        }

        public async Task<bool> DeleteUserAsync(Guid userId, CancellationToken cancellationToken = default)
        {
            // Thêm bảng nghiệp vụ của người dùng → xoá tường minh ở đây, TRƯỚC khi xoá tài khoản
            await Context.RefreshTokens.IgnoreQueryFilters().Where(t => t.UserId == userId).ExecuteDeleteAsync(cancellationToken);

            // Tài khoản: AspNetUserRoles / Logins / Tokens / Claims cascade ở DB
            var deleted = await Context.Users.Where(u => u.Id == userId).ExecuteDeleteAsync(cancellationToken);
            return deleted > 0;
        }
    }
}

using Microsoft.EntityFrameworkCore;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Repositories.Auths;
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

        public async Task<bool> DeleteUserAndDataAsync(Guid userId, CancellationToken cancellationToken = default)
        {
            // Thêm bảng nghiệp vụ của người dùng → xoá tường minh ở đây, TRƯỚC khi xoá tài khoản
            await Context.RefreshTokens.IgnoreQueryFilters().Where(t => t.UserId == userId).ExecuteDeleteAsync(cancellationToken);

            // Tài khoản: AspNetUserRoles / Logins / Tokens / Claims cascade ở DB
            var deleted = await Context.Users.Where(u => u.Id == userId).ExecuteDeleteAsync(cancellationToken);
            return deleted > 0;
        }
    }
}

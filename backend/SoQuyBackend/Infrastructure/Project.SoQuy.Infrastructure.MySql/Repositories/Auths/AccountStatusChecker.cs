using Microsoft.EntityFrameworkCore;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Share.Enums.Auths;
using Project.SoQuy.Domain.Share.Models.Auths;
using Project.SoQuy.Infrastructure.MySql.Repositories.Base;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Infrastructure.MySql.Repositories.Auths
{
    internal sealed class AccountStatusChecker(ILazyloadProvider lazyloadProvider) : RepositoryBase<UserEntity>(lazyloadProvider), IAccountStatusChecker
    {
        public async Task<SessionStatus> GetSessionStatusAsync(Guid userId, Guid sessionId, CancellationToken cancellationToken = default)
        {
            // Một truy vấn theo khoá chính + index SessionId; so thời gian trong bộ nhớ (giống UserManager.IsLockedOutAsync).
            var row = await GetAll().Where(u => u.Id == userId)
                .Select(u => new
                {
                    u.LockoutEnabled,
                    u.LockoutEnd,
                    SessionActive = Context.RefreshTokens.Any(t => t.SessionId == sessionId && t.UserId == userId && !t.IsRevoked),
                })
                .FirstOrDefaultAsync(cancellationToken);
            if (row is null) return SessionStatus.Suspended;
            if (row.LockoutEnabled && row.LockoutEnd.HasValue && row.LockoutEnd.Value > DateTimeOffset.UtcNow) return SessionStatus.Suspended;
            return row.SessionActive ? SessionStatus.Active : SessionStatus.Revoked;
        }
    }
}

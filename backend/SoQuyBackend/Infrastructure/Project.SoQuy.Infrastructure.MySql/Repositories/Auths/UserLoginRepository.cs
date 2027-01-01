using Microsoft.AspNetCore.Identity;
using Project.SoQuy.Domain.Repositories.Auths;
using Project.SoQuy.Infrastructure.MySql.Repositories.Base;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Infrastructure.MySql.Repositories.Auths
{
    internal sealed class UserLoginRepository(ILazyloadProvider lazyloadProvider) : RepositoryBase<IdentityUserLogin<Guid>>(lazyloadProvider), IUserLoginRepository
    {
    }
}

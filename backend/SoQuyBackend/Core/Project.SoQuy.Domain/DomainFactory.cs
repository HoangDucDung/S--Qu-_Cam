using Microsoft.Extensions.DependencyInjection;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Managers.Base;
using Project.SoQuy.Domain.Managers.Funds;

namespace Project.SoQuy.Domain
{
    public static class DomainFactory
    {

        public static IServiceCollection AddAuthDomainFactory(this IServiceCollection services)
        {
            services.AddScoped<IAuthManager, AuthManager>();
            services.AddScoped<IUserSoQuyManager, UserSoQuyManager>();
            services.AddScoped<IRefreshTokenManager, RefreshTokenManager>();
            return services;
        }

        public static IServiceCollection AddBusinessDomainFactory(this IServiceCollection services)
        {
            services.AddScoped<IUserSoQuyManager, UserSoQuyManager>();
            services.AddScoped<IImageUploadManager, ImageUploadManager>();
            services.AddScoped<IFundManager, FundManager>();
            return services;
        }
    }
}

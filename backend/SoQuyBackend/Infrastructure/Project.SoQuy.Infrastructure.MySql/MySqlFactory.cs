using Microsoft.Extensions.DependencyInjection;
using Project.SoQuy.Domain.Repositories.Auths;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Domain.Share.Models.Auths;
using Project.SoQuy.Infrastructure.MySql.Repositories.Auths;
using Project.SoQuy.Infrastructure.MySql.Repositories.Base;

namespace Project.SoQuy.Infrastructure.MySql
{
    public static class MySqlFactory
    {
        public static IServiceCollection AddAuthMySqlFactory(this IServiceCollection services)
        {
            services.AddScoped<IAuthRepository, AuthRepository>();
            services.AddScoped<IUserLoginRepository, UserLoginRepository>();
            services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();
            return services;
        }

        public static IServiceCollection AddBaseMySqlFactory(this IServiceCollection services)
        {
            services.AddScoped<IUnitOfWork, UnitOfWork>();
            // Từ chối token của tài khoản bị khoá ở mọi request (JwtBearerEvents.OnTokenValidated — cả Auth và Business)
            services.AddScoped<IAccountStatusChecker, AccountStatusChecker>();
            return services;
        }

        public static IServiceCollection AddBusinessMySqlFactory(this IServiceCollection services)
        {
            services.AddScoped<IAuthRepository, AuthRepository>();
            // Xoá tài khoản (xoá cứng người dùng + mọi dữ liệu)
            services.AddScoped<IAccountDeletionRepository, AccountDeletionRepository>();
            return services;
        }
    }
}

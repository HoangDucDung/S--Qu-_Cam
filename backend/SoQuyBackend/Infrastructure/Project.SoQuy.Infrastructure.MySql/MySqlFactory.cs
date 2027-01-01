using Microsoft.Extensions.DependencyInjection;
using Project.SoQuy.Domain.Repositories.AccountDeletions;
using Project.SoQuy.Domain.Repositories.Auths;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Domain.Repositories.Funds;
using Project.SoQuy.Domain.Share.Models.Auths;
using Project.SoQuy.Infrastructure.MySql.Repositories.AccountDeletions;
using Project.SoQuy.Infrastructure.MySql.Repositories.Auths;
using Project.SoQuy.Infrastructure.MySql.Repositories.Base;
using Project.SoQuy.Infrastructure.MySql.Repositories.Funds;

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
            // Yêu cầu xóa tài khoản: Auth đọc khi đăng nhập và hủy, Business ghi nhận và xóa hẳn
            services.AddScoped<IAccountDeletionRequestRepository, AccountDeletionRequestRepository>();
            services.AddScoped<IAccountDeletionVerificationRepository, AccountDeletionVerificationRepository>();
            return services;
        }

        public static IServiceCollection AddBusinessMySqlFactory(this IServiceCollection services)
        {
            services.AddScoped<IAuthRepository, AuthRepository>();
            // Xoá tài khoản (xoá cứng người dùng + mọi dữ liệu)
            services.AddScoped<IAccountDeletionRepository, AccountDeletionRepository>();
            // Quỹ
            services.AddScoped<IFundRepository, FundRepository>();
            services.AddScoped<IFundMemberRepository, FundMemberRepository>();
            services.AddScoped<IFundAuditLogRepository, FundAuditLogRepository>();
            return services;
        }
    }
}

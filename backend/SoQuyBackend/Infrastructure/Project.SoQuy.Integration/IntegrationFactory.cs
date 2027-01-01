using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Project.SoQuy.Integration.IdentityTokens;

namespace Project.SoQuy.Integration
{
    public static class IntegrationFactory
    {
        /// <summary>
        /// Đăng ký lớp kiểm ID token dùng chung. Google và Apple cùng gọi, chỉ đăng ký một lần.
        /// </summary>
        public static IServiceCollection AddIdentityTokenValidator(this IServiceCollection services)
        {
            services.TryAddScoped<IIdentityTokenValidator, IdentityTokenValidator>();
            return services;
        }
    }
}
